from typing import Optional, List
from fastapi import APIRouter, Depends, Query, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from datetime import datetime, timezone

from app.database import get_db
from app.models.user import User
from app.models.table import Table
from app.models.audit_log import AuditLog
from app.models.restaurant import Restaurant
from app.routers.auth import get_current_user
from app.repositories.table_session_repository import TableSessionRepository
from app.services.order_service import OrderService
from app.services.notification_service import NotificationService
from app.services.websocket_service import ws_manager

router = APIRouter(prefix="/table-sessions", tags=["Table Session Management"])


def get_user_restaurant_id(current_user: User, db: Session) -> str:
    if current_user.restaurant_id:
        return current_user.restaurant_id
    r = db.query(Restaurant).filter(Restaurant.user_id == current_user.id).first()
    if not r:
        r = db.query(Restaurant).first()
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active restaurant found.")
    return r.id


def _log_audit(db: Session, user_id: str, action: str, entity_type: str, entity_id: str, old_val: Optional[str] = None, new_val: Optional[str] = None):
    audit = AuditLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        old_value=old_val,
        new_value=new_val
    )
    db.add(audit)
    db.commit()


class OpenSessionRequest(BaseModel):
    guest_count: int = 2


class OverrideRequest(BaseModel):
    reason: str


class CloseSessionRequest(BaseModel):
    reason: Optional[str] = "Customer dining completed & payment processed."


@router.get("/bill-requests")
def list_bill_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = get_user_restaurant_id(current_user, db)
    sessions = TableSessionRepository.get_bill_requests(db, restaurant_id)

    formatted = []
    for s in sessions:
        table_num = s.table.table_number if s.table else "N/A"
        waiter_name = s.waiter.full_name if s.waiter else "Unassigned"
        orders_list = [OrderService.format_order_response(o)["order"] for o in s.orders]
        total_subtotal = sum([o["total_amount"] for o in orders_list])

        now = datetime.now(timezone.utc)
        duration_mins = int((now - (s.started_at.replace(tzinfo=timezone.utc) if s.started_at.tzinfo is None else s.started_at)).total_seconds() / 60) if s.started_at else 0

        formatted.append({
            "session_id": s.id,
            "session_number": s.session_number,
            "table_id": s.table_id,
            "table_number": table_num,
            "guest_count": s.guest_count,
            "status": s.status,
            "waiter_name": waiter_name,
            "duration_minutes": duration_mins,
            "bill_requested_at": s.bill_requested_at.isoformat() if s.bill_requested_at else None,
            "orders_count": len(orders_list),
            "estimated_total": round(total_subtotal, 2),
            "orders": orders_list
        })

    return {
        "status": "success",
        "count": len(formatted),
        "bill_requests": formatted
    }


@router.get("/tables/{table_id}")
def get_active_session_by_table(
    table_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    session = TableSessionRepository.get_active_session_by_table(db, table_id)
    if not session:
        return {"status": "success", "session": None, "orders": []}

    orders = [OrderService.format_order_response(o)["order"] for o in session.orders]
    return {
        "status": "success",
        "session": {
            "id": session.id,
            "restaurant_id": session.restaurant_id,
            "table_id": session.table_id,
            "session_number": session.session_number,
            "status": session.status,
            "guest_count": session.guest_count,
            "waiter_id": session.waiter_id,
            "started_at": session.started_at.isoformat() if session.started_at else None,
            "bill_requested_at": session.bill_requested_at.isoformat() if session.bill_requested_at else None,
            "closed_at": session.closed_at.isoformat() if session.closed_at else None,
            "orders_count": len(session.orders)
        },
        "orders": orders
    }


@router.post("/tables/{table_id}/open")
def open_table_session(
    table_id: str,
    req: OpenSessionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    restaurant_id = get_user_restaurant_id(current_user, db)
    table = db.query(Table).filter(Table.id == table_id).first()
    if not table:
        raise HTTPException(status_code=404, detail="Table not found.")

    session = TableSessionRepository.get_or_create_active_session(
        db=db,
        restaurant_id=restaurant_id,
        table_id=table_id,
        guest_count=req.guest_count,
        waiter_id=current_user.id
    )
    table.status = "Occupied"
    db.commit()

    _log_audit(db, current_user.id, "SESSION_OPENED", "TableSession", session.id, None, f"Status: OPEN, Guests: {req.guest_count}")

    return {
        "status": "success",
        "session": {
            "id": session.id,
            "session_number": session.session_number,
            "table_id": session.table_id,
            "status": session.status,
            "guest_count": session.guest_count
        }
    }


@router.post("/{session_id}/request-bill")
def request_bill(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    is_valid, err_msg, unresolved = TableSessionRepository.validate_session_for_billing(db, session_id)
    if not is_valid:
        raise HTTPException(status_code=400, detail={
            "message": err_msg,
            "unresolved_orders": unresolved
        })

    session = TableSessionRepository.request_bill(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Table Session not found.")

    table_num = session.table.table_number if session.table else "N/A"
    waiter_name = current_user.full_name or "Rahul"

    _log_audit(db, current_user.id, "BILL_REQUESTED", "TableSession", session.id, "DINING", "BILL_REQUESTED")

    NotificationService.notify(
        db=db,
        restaurant_id=session.restaurant_id,
        type="BILL_REQUESTED",
        title=f"Bill Requested — Table {table_num}",
        message=f"Table {table_num} ({session.guest_count} Guests) requested bill. Requested by {waiter_name}.",
        role_target="manager",
        table_id=session.table_id
    )

    return {
        "status": "success",
        "message": f"Bill requested for Table {table_num}.",
        "session": {
            "id": session.id,
            "status": session.status,
            "bill_requested_at": session.bill_requested_at.isoformat() if session.bill_requested_at else None
        }
    }


@router.post("/{session_id}/cancel-bill-request")
def cancel_bill_request(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    session = TableSessionRepository.cancel_bill_request(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Table Session not found.")

    table_num = session.table.table_number if session.table else "N/A"
    _log_audit(db, current_user.id, "BILL_REQUEST_CANCELLED", "TableSession", session.id, "BILL_REQUESTED", "DINING")

    NotificationService.notify(
        db=db,
        restaurant_id=session.restaurant_id,
        type="BILL_REQUEST_CANCELLED",
        title=f"Bill Request Cancelled — Table {table_num}",
        message=f"Bill request for Table {table_num} was cancelled. Customer resumed dining.",
        role_target="manager",
        table_id=session.table_id
    )

    return {
        "status": "success",
        "message": f"Bill request cancelled for Table {table_num}. Table status restored to DINING.",
        "session_id": session.id
    }


@router.post("/{session_id}/override-unresolved")
def override_unresolved_orders(
    session_id: str,
    req: OverrideRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["manager", "admin", "owner"]:
        raise HTTPException(status_code=403, detail="Manager override requires manager privileges.")

    session = TableSessionRepository.request_bill(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Table Session not found.")

    _log_audit(db, current_user.id, "MANAGER_OVERRIDE_BILL_REQUEST", "TableSession", session.id, "UNRESOLVED_ORDERS", f"Reason: {req.reason}")

    return {
        "status": "success",
        "message": "Manager override approved. Bill requested.",
        "session_id": session.id
    }


@router.post("/{session_id}/start-billing")
def start_billing(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    session = TableSessionRepository.start_billing(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Table Session not found.")

    _log_audit(db, current_user.id, "BILLING_STARTED", "TableSession", session.id, "BILL_REQUESTED", "BILLING_IN_PROGRESS")

    return {
        "status": "success",
        "message": "Billing in progress for session.",
        "session_id": session.id
    }


@router.post("/{session_id}/close")
def close_table_session(
    session_id: str,
    req: Optional[CloseSessionRequest] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reason = req.reason if req else "Customer dining completed & payment processed."
    session = TableSessionRepository.close_session(db, session_id, reason=reason)
    if not session:
        raise HTTPException(status_code=404, detail="Table Session not found.")

    table_num = session.table.table_number if session.table else "N/A"
    _log_audit(db, current_user.id, "SESSION_CLOSED", "TableSession", session.id, "BILLING_IN_PROGRESS", "CLOSED")

    NotificationService.notify(
        db=db,
        restaurant_id=session.restaurant_id,
        type="CLEANING_REQUIRED",
        title=f"Cleaning Required — Table {table_num}",
        message=f"Table {table_num} session closed. Guests have left. Table requires cleaning.",
        role_target="all",
        table_id=session.table_id
    )

    return {
        "status": "success",
        "message": f"Table session #{session.session_number} closed. Table {table_num} marked CLEANING REQUIRED.",
        "session_id": session.id
    }
