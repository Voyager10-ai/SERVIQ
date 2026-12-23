import asyncio
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, Query, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.database import get_db
from app.models.user import User
from app.models.table import Table
from app.models.order import Order, OrderItem
from app.models.dish import Dish
from app.models.kitchen_station import KitchenStation
from app.models.table_session import TableSession
from app.models.audit_log import AuditLog
from app.models.restaurant import Restaurant
from app.models.staff_status import StaffStatus
from app.models.operational_alert import OperationalAlert
from app.models.staff_shift import StaffShift
from app.routers.auth import get_current_user
from app.services.order_service import OrderService
from app.services.alert_service import AlertService
from app.services.websocket_service import ws_manager

router = APIRouter(prefix="/manager", tags=["Manager Operations Dashboard"])


def get_user_restaurant_id(current_user: User, db: Session) -> str:
    if current_user.restaurant_id:
        return current_user.restaurant_id
    r = db.query(Restaurant).filter(Restaurant.user_id == current_user.id).first()
    if not r:
        r = db.query(Restaurant).first()
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active restaurant found.")
    return r.id


# Pydantic Schemas for Manager Requests
class TableTransferRequest(BaseModel):
    new_waiter_id: str
    reason: str = Field(..., min_length=2, description="Reason for table transfer (e.g. Shift Change)")

class ShiftEndRequest(BaseModel):
    target_waiter_id: str
    reason: str = "Staff Shift Handover"

class StaffStatusUpdateRequest(BaseModel):
    status: str = Field(..., description="OFFLINE, AVAILABLE, ON_DUTY, ON_BREAK, BUSY, OFF_SHIFT")

class OrderPriorityRequest(BaseModel):
    priority: str = Field(..., description="normal, high, urgent")

class OrderCancelRequest(BaseModel):
    reason: str = Field(..., min_length=2, description="Cancellation reason")

class DishAvailabilityRequest(BaseModel):
    is_available: bool
    reason: Optional[str] = None

class StationDisableRequest(BaseModel):
    is_disabled: bool
    reason: Optional[str] = None

class OperatingStatusRequest(BaseModel):
    operating_status: str = Field(..., description="OPEN, BUSY, PAUSED, CLOSED")


@router.get("/dashboard")
def get_manager_dashboard_full(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = get_user_restaurant_id(current_user, db)
    restaurant = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()

    # 1. Tables Overview
    tables = db.query(Table).filter(Table.restaurant_id == restaurant_id).all()
    total_tables = len(tables)
    active_tables_list = [t for t in tables if t.status not in ["Available", "Disabled"]]
    active_tables_count = len(active_tables_list)

    # Table status counters
    available_tables_count = len([t for t in tables if t.status == "Available"])
    bill_requested_tables_count = len([t for t in tables if t.status == "Bill Requested"])
    cleaning_required_tables_count = len([t for t in tables if t.status == "Cleaning Required"])
    cleaning_in_progress_tables_count = len([t for t in tables if t.status == "Cleaning"])

    # 2. Active Orders & Lifecycle Metrics
    active_orders = (
        db.query(Order)
        .filter(
            Order.restaurant_id == restaurant_id,
            Order.status.in_(["Waiting for Order", "Order Confirmed", "Accepted", "Preparing", "Ready", "Serving", "Dining", "Bill Requested"])
        )
        .all()
    )

    preparing_count = len([o for o in active_orders if o.status in ["Accepted", "Preparing"]])
    ready_count = len([o for o in active_orders if o.status == "Ready"])

    now = datetime.now(timezone.utc)
    delayed_orders: List[Dict[str, Any]] = []

    for order in active_orders:
        ref_time = order.preparation_started_at or order.accepted_at or order.confirmed_at or order.created_at
        if ref_time:
            if ref_time.tzinfo is None:
                ref_time = ref_time.replace(tzinfo=timezone.utc)
            waiting_mins = int((now - ref_time).total_seconds() / 60)
        else:
            waiting_mins = 0

        # Delay detection (25+ mins)
        if waiting_mins >= 25 and order.status in ["Preparing", "Accepted", "Waiting for Order", "Order Confirmed"]:
            delayed_orders.append({
                "order_id": order.id,
                "order_number": getattr(order, "order_number", 1000),
                "table_number": order.table.table_number if order.table else "N/A",
                "table_id": order.table_id,
                "status": order.status,
                "waiting_minutes": waiting_mins,
                "waiter_name": order.waiter.full_name if order.waiter else "Unassigned"
            })
            # Deduplicated Alert for Delayed Order
            AlertService.create_or_update_alert(
                db=db,
                restaurant_id=restaurant_id,
                alert_type="ORDER_DELAYED",
                priority="WARNING",
                title=f"Order #{getattr(order, 'order_number', 1000)} Delayed",
                message=f"Order #{getattr(order, 'order_number', 1000)} on Table {order.table.table_number if order.table else ''} has been waiting {waiting_mins} mins.",
                related_table_id=order.table_id,
                related_order_id=order.id,
            )

    # 3. Kitchen Stations Monitoring
    stations = db.query(KitchenStation).filter(KitchenStation.restaurant_id == restaurant_id).all()
    station_metrics: List[Dict[str, Any]] = []

    for st in stations:
        st_items = db.query(OrderItem).filter(OrderItem.station_id == st.id).all()
        st_active = len([i for i in st_items if i.status in ["Pending", "Preparing"]])
        st_preparing = len([i for i in st_items if i.status == "Preparing"])
        st_ready = len([i for i in st_items if i.status == "Ready"])

        station_metrics.append({
            "id": st.id,
            "name": st.name,
            "description": st.description,
            "is_active": st.is_active,
            "is_disabled": st.is_disabled,
            "disabled_reason": st.disabled_reason,
            "active_orders_count": st_active,
            "preparing_items_count": st_preparing,
            "ready_items_count": st_ready,
        })

    # 4. Waiter & Staff Workload Monitoring
    staff_users = db.query(User).filter(User.restaurant_id == restaurant_id).all()
    staff_workload: List[Dict[str, Any]] = []

    for u in staff_users:
        if u.role in ["waiter", "staff", "manager", "owner"]:
            u_status_obj = db.query(StaffStatus).filter(StaffStatus.user_id == u.id).first()
            current_status = u_status_obj.status if u_status_obj else "AVAILABLE"

            assigned_tables = db.query(Table).filter(Table.restaurant_id == restaurant_id, Table.waiter_id == u.id).all()
            assigned_active_tables = [t for t in assigned_tables if t.status not in ["Available", "Disabled"]]
            assigned_active_orders = [o for o in active_orders if o.waiter_id == u.id]

            staff_workload.append({
                "id": u.id,
                "name": u.full_name,
                "role": u.role,
                "employee_id": u.employee_id or "EMP-01",
                "status": current_status,
                "break_requested": u_status_obj.break_requested_at is not None if u_status_obj else False,
                "active_tables_count": len(assigned_active_tables),
                "active_orders_count": len(assigned_active_orders),
                "assigned_tables": [{"id": t.id, "table_number": t.table_number, "status": t.status} for t in assigned_active_tables]
            })

    # 5. Operational Alerts
    alerts = (
        db.query(OperationalAlert)
        .filter(OperationalAlert.restaurant_id == restaurant_id, OperationalAlert.is_resolved == False)
        .order_by(desc(OperationalAlert.created_at))
        .all()
    )
    formatted_alerts = [AlertService.format_alert_response(a) for a in alerts]

    # 6. Recent Audit Trail
    recent_logs = (
        db.query(AuditLog)
        .order_by(desc(AuditLog.timestamp))
        .limit(10)
        .all()
    )
    formatted_logs = [
        {
            "id": l.id,
            "action": l.action,
            "entity_type": l.entity_type,
            "entity_id": l.entity_id,
            "old_value": l.old_value,
            "new_value": l.new_value,
            "timestamp": l.timestamp.isoformat() if l.timestamp else None
        }
        for l in recent_logs
    ]

    return {
        "status": "success",
        "operating_status": getattr(restaurant, "operating_status", "OPEN"),
        "timestamp": now.isoformat(),
        "metrics": {
            "total_tables": total_tables,
            "active_tables": active_tables_count,
            "available_tables": available_tables_count,
            "active_orders": len(active_orders),
            "preparing": preparing_count,
            "ready": ready_count,
            "bill_requests": bill_requested_tables_count,
            "cleaning_required": cleaning_required_tables_count,
            "cleaning_in_progress": cleaning_in_progress_tables_count,
            "delayed_orders_count": len(delayed_orders),
            "unresolved_alerts_count": len(alerts)
        },
        "delayed_orders": delayed_orders,
        "kitchen_stations": station_metrics,
        "staff": staff_workload,
        "alerts": formatted_alerts,
        "active_orders": [OrderService.format_order_response(o)["order"] for o in active_orders],
        "tables": [
            {
                "id": t.id,
                "table_number": t.table_number,
                "capacity": t.capacity,
                "status": t.status,
                "waiter_id": t.waiter_id,
                "waiter_name": t.waiter.full_name if t.waiter else "Unassigned",
                "active_session": t.table_sessions[0].id if getattr(t, "table_sessions", None) and t.table_sessions[0].status not in ["CLOSED"] else None
            }
            for t in tables
        ],
        "audit_trail": formatted_logs
    }


# Operational Alerts Endpoints
@router.get("/alerts")
def get_operational_alerts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = get_user_restaurant_id(current_user, db)
    alerts = (
        db.query(OperationalAlert)
        .filter(OperationalAlert.restaurant_id == restaurant_id, OperationalAlert.is_resolved == False)
        .order_by(desc(OperationalAlert.created_at))
        .all()
    )
    return {"status": "success", "count": len(alerts), "alerts": [AlertService.format_alert_response(a) for a in alerts]}


@router.post("/alerts/{alert_id}/resolve")
def resolve_operational_alert(
    alert_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    alert = AlertService.resolve_alert(db, alert_id, current_user.id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found.")

    # Audit Log Entry
    audit = AuditLog(
        user_id=current_user.id,
        action="OPERATIONAL_ALERT_RESOLVED",
        entity_type="OPERATIONAL_ALERT",
        entity_id=alert.id,
        old_value="UNRESOLVED",
        new_value="RESOLVED"
    )
    db.add(audit)
    db.commit()

    return {"status": "success", "message": "Alert marked as resolved.", "alert_id": alert_id}


# Table Transfer Endpoints
@router.post("/tables/{table_id}/transfer")
def transfer_table_session(
    table_id: str,
    req: TableTransferRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    table = db.query(Table).filter(Table.id == table_id).first()
    if not table:
        raise HTTPException(status_code=404, detail="Table not found.")

    new_waiter = db.query(User).filter(User.id == req.new_waiter_id).first()
    if not new_waiter:
        raise HTTPException(status_code=404, detail="Target waiter user not found.")

    old_waiter_name = table.waiter.full_name if table.waiter else "Unassigned"
    table.waiter_id = new_waiter.id

    # Update active table session if present
    active_session = db.query(TableSession).filter(TableSession.table_id == table_id, TableSession.status != "CLOSED").first()
    if active_session:
        active_session.waiter_id = new_waiter.id

    # Audit Log Entry
    audit = AuditLog(
        user_id=current_user.id,
        action="TABLE_TRANSFERRED",
        entity_type="TABLE",
        entity_id=table.id,
        old_value=f"Waiter: {old_waiter_name}",
        new_value=f"Waiter: {new_waiter.full_name} | Reason: {req.reason}"
    )
    db.add(audit)
    db.commit()

    # Broadcast WebSocket event
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.create_task(
                ws_manager.broadcast({
                    "event": "TABLE_TRANSFERRED",
                    "table_id": table.id,
                    "table_number": table.table_number,
                    "old_waiter": old_waiter_name,
                    "new_waiter": new_waiter.full_name,
                    "reason": req.reason,
                    "transferred_by": current_user.full_name
                })
            )
    except Exception:
        pass

    return {
        "status": "success",
        "message": f"Table {table.table_number} transferred to {new_waiter.full_name}.",
        "table_id": table.id,
        "new_waiter_id": new_waiter.id
    }


@router.post("/shifts/end")
def bulk_transfer_shift_tables(
    req: ShiftEndRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = get_user_restaurant_id(current_user, db)
    target_waiter = db.query(User).filter(User.id == req.target_waiter_id).first()
    if not target_waiter:
        raise HTTPException(status_code=404, detail="Target waiter not found.")

    # Find active tables assigned to current staff
    assigned_tables = db.query(Table).filter(Table.restaurant_id == restaurant_id, Table.waiter_id == current_user.id).all()
    transferred_count = 0

    for t in assigned_tables:
        if t.status not in ["Available", "Disabled"]:
            t.waiter_id = target_waiter.id
            transferred_count += 1
            # Update session
            active_sess = db.query(TableSession).filter(TableSession.table_id == t.id, TableSession.status != "CLOSED").first()
            if active_sess:
                active_sess.waiter_id = target_waiter.id

    # Update staff status to OFF_SHIFT
    staff_stat = db.query(StaffStatus).filter(StaffStatus.user_id == current_user.id).first()
    if staff_stat:
        staff_stat.status = "OFF_SHIFT"

    audit = AuditLog(
        user_id=current_user.id,
        action="SHIFT_END_BULK_TRANSFER",
        entity_type="STAFF_SHIFT",
        entity_id=current_user.id,
        old_value=f"Shift Ended for {current_user.full_name}",
        new_value=f"Transferred {transferred_count} tables to {target_waiter.full_name}"
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "message": f"Shift ended. {transferred_count} active tables transferred to {target_waiter.full_name}.",
        "transferred_tables_count": transferred_count
    }


# Staff Status Update Endpoint
@router.patch("/staff/{staff_user_id}/status")
def update_staff_availability_status(
    staff_user_id: str,
    req: StaffStatusUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    staff = db.query(User).filter(User.id == staff_user_id).first()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff user not found.")

    staff_stat = db.query(StaffStatus).filter(StaffStatus.user_id == staff_user_id).first()
    if not staff_stat:
        staff_stat = StaffStatus(user_id=staff_user_id, restaurant_id=staff.restaurant_id or get_user_restaurant_id(current_user, db))
        db.add(staff_stat)

    old_status = staff_stat.status
    staff_stat.status = req.status
    staff_stat.updated_at = datetime.now(timezone.utc)

    # Check for active tables if going ON_BREAK
    active_tables = db.query(Table).filter(Table.waiter_id == staff_user_id, Table.status.in_(["Occupied", "Waiting for Order", "Order Confirmed", "Preparing", "Dining", "Bill Requested"])).all()
    has_active_tables_warning = len(active_tables) > 0 and req.status == "ON_BREAK"

    audit = AuditLog(
        user_id=current_user.id,
        action="STAFF_STATUS_UPDATED",
        entity_type="USER",
        entity_id=staff.id,
        old_value=old_status,
        new_value=f"Status: {req.status} | Manager Override by {current_user.full_name}"
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "message": f"Staff status updated to {req.status}.",
        "has_active_tables_warning": has_active_tables_warning,
        "active_tables_count": len(active_tables)
    }


# Order Priority & Cancellation Actions
@router.post("/orders/{order_id}/priority")
def set_order_priority(
    order_id: str,
    req: OrderPriorityRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    old_pri = order.priority
    order.priority = req.priority

    audit = AuditLog(
        user_id=current_user.id,
        action="ORDER_PRIORITY_CHANGED",
        entity_type="ORDER",
        entity_id=order.id,
        old_value=old_pri,
        new_value=req.priority
    )
    db.add(audit)
    db.commit()

    return {"status": "success", "message": f"Order priority changed to {req.priority}.", "order_id": order_id}


@router.post("/orders/{order_id}/cancel")
def cancel_order_by_manager(
    order_id: str,
    req: OrderCancelRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    order.status = "Cancelled"
    order.cancelled_at = datetime.now(timezone.utc)
    order.cancellation_reason = req.reason

    for item in order.items:
        item.status = "Cancelled"

    audit = AuditLog(
        user_id=current_user.id,
        action="ORDER_CANCELLED_BY_MANAGER",
        entity_type="ORDER",
        entity_id=order.id,
        old_value="ACTIVE",
        new_value=f"Reason: {req.reason}"
    )
    db.add(audit)
    db.commit()

    return {"status": "success", "message": f"Order #{getattr(order, 'order_number', 1000)} cancelled.", "order_id": order_id}


# Quick Dish & Station Controls
@router.post("/dishes/{dish_id}/availability")
def toggle_dish_availability(
    dish_id: str,
    req: DishAvailabilityRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dish = db.query(Dish).filter(Dish.id == dish_id).first()
    if not dish:
        raise HTTPException(status_code=404, detail="Dish not found.")

    dish.is_available = req.is_available
    status_str = "Available" if req.is_available else "Unavailable"

    audit = AuditLog(
        user_id=current_user.id,
        action="DISH_AVAILABILITY_TOGGLED",
        entity_type="DISH",
        entity_id=dish.id,
        old_value=str(not req.is_available),
        new_value=f"Available: {req.is_available} | Reason: {req.reason or 'Manager Quick Toggle'}"
    )
    db.add(audit)
    db.commit()

    if not req.is_available:
        AlertService.create_or_update_alert(
            db=db,
            restaurant_id=get_user_restaurant_id(current_user, db),
            alert_type="DISH_UNAVAILABLE",
            priority="INFO",
            title=f"Dish {dish.name} Marked Unavailable",
            message=f"Dish '{dish.name}' was marked unavailable by manager {current_user.full_name}."
        )

    return {"status": "success", "message": f"Dish '{dish.name}' status set to {status_str}.", "dish_id": dish.id}


@router.post("/stations/{station_id}/disable")
def disable_kitchen_station(
    station_id: str,
    req: StationDisableRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    st = db.query(KitchenStation).filter(KitchenStation.id == station_id).first()
    if not st:
        raise HTTPException(status_code=404, detail="Kitchen station not found.")

    st.is_disabled = req.is_disabled
    st.disabled_reason = req.reason if req.is_disabled else None

    audit = AuditLog(
        user_id=current_user.id,
        action="KITCHEN_STATION_DISABLED_TOGGLE",
        entity_type="KITCHEN_STATION",
        entity_id=st.id,
        old_value=str(not req.is_disabled),
        new_value=f"Disabled: {req.is_disabled} | Reason: {req.reason or 'N/A'}"
    )
    db.add(audit)
    db.commit()

    if req.is_disabled:
        AlertService.create_or_update_alert(
            db=db,
            restaurant_id=get_user_restaurant_id(current_user, db),
            alert_type="KITCHEN_STATION_DELAYED",
            priority="WARNING",
            title=f"Station '{st.name}' Disabled",
            message=f"Station '{st.name}' has been disabled by manager. Reason: {req.reason or 'Equipment Issue'}"
        )

    return {"status": "success", "message": f"Station '{st.name}' disabled state set to {req.is_disabled}.", "station_id": st.id}


@router.post("/restaurant/status")
def update_restaurant_operating_status(
    req: OperatingStatusRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = get_user_restaurant_id(current_user, db)
    r = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Restaurant not found.")

    old_status = getattr(r, "operating_status", "OPEN")
    r.operating_status = req.operating_status

    audit = AuditLog(
        user_id=current_user.id,
        action="RESTAURANT_OPERATING_STATUS_CHANGED",
        entity_type="RESTAURANT",
        entity_id=r.id,
        old_value=old_status,
        new_value=req.operating_status
    )
    db.add(audit)
    db.commit()

    return {"status": "success", "message": f"Restaurant operating status updated to {req.operating_status}.", "operating_status": req.operating_status}


# End-of-Day Closing Checklist Verification
@router.get("/closing-check")
def end_of_day_closing_check(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = get_user_restaurant_id(current_user, db)

    tables = db.query(Table).filter(Table.restaurant_id == restaurant_id).all()
    active_tables = [t for t in tables if t.status not in ["Available", "Disabled"]]

    active_orders = (
        db.query(Order)
        .filter(
            Order.restaurant_id == restaurant_id,
            Order.status.in_(["Waiting for Order", "Order Confirmed", "Accepted", "Preparing", "Ready", "Serving", "Dining", "Bill Requested"])
        )
        .all()
    )

    bill_requested_tables = [t for t in tables if t.status == "Bill Requested"]
    cleaning_required_tables = [t for t in tables if t.status in ["Cleaning Required", "Cleaning"]]

    can_close = len(active_tables) == 0 and len(active_orders) == 0 and len(bill_requested_tables) == 0

    return {
        "status": "success",
        "can_close": can_close,
        "active_tables_count": len(active_tables),
        "active_orders_count": len(active_orders),
        "bill_requests_count": len(bill_requested_tables),
        "pending_cleaning_count": len(cleaning_required_tables),
        "blocking_reasons": [
            f"{len(active_tables)} active dining tables remain open." if active_tables else None,
            f"{len(active_orders)} active orders are still in progress." if active_orders else None,
            f"{len(bill_requested_tables)} bill requests are pending closure." if bill_requested_tables else None
        ]
    }


# System Operational Health Monitoring (Requirement #25, #26, #27)
@router.get("/health")
def get_system_operational_health(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    from app.services.websocket_service import ws_manager
    restaurant_id = get_user_restaurant_id(current_user, db)

    # Kitchen display stations status
    disabled_stations = db.query(KitchenStation).filter(
        KitchenStation.restaurant_id == restaurant_id,
        KitchenStation.is_disabled == True
    ).count()

    # Active staff count
    staff_online = db.query(StaffStatus).filter(
        StaffStatus.restaurant_id == restaurant_id,
        StaffStatus.status.in_(["AVAILABLE", "ON_DUTY", "BUSY"])
    ).count()

    # Active WS connections for this restaurant
    ws_connections = ws_manager.active_connections.get(restaurant_id, [])

    return {
        "status": "success",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "health": {
            "kitchen_connection": "CONNECTED" if disabled_stations == 0 else "ATTENTION",
            "waiter_devices_online": staff_online,
            "active_websockets_count": len(ws_connections),
            "database_status": "CONNECTED",
            "system_status": "NORMAL" if disabled_stations == 0 else "ATTENTION"
        }
    }


# End-of-Day Operational Summary (Requirement #29)
@router.get("/end-of-day-summary")
def get_end_of_day_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = get_user_restaurant_id(current_user, db)
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

    all_today_orders = db.query(Order).filter(
        Order.restaurant_id == restaurant_id,
        Order.created_at >= today_start
    ).all()

    completed_orders = [o for o in all_today_orders if o.status == "Completed"]
    cancelled_orders = [o for o in all_today_orders if o.status == "Cancelled"]

    # Calculate average prep time
    prep_times = []
    for o in completed_orders:
        if o.preparation_started_at and o.ready_at:
            delta_mins = (o.ready_at - o.preparation_started_at).total_seconds() / 60.0
            prep_times.append(delta_mins)

    avg_prep_mins = round(sum(prep_times) / len(prep_times), 1) if prep_times else 15.0

    return {
        "status": "success",
        "date": today_start.strftime("%Y-%m-%d"),
        "summary": {
            "tables_served": len(completed_orders),
            "total_orders": len(all_today_orders),
            "completed_orders": len(completed_orders),
            "cancelled_orders": len(cancelled_orders),
            "bill_requests_processed": len(completed_orders),
            "avg_order_prep_time_mins": avg_prep_mins,
            "active_tables": db.query(Table).filter(Table.restaurant_id == restaurant_id, Table.status != "Available").count()
        }
    }
