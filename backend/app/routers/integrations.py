from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.table import Table
from app.models.audit_log import AuditLog
from app.services.billing_integration_service import BillingIntegrationService
from app.services.alert_service import AlertService
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/integrations", tags=["Integration Contracts"])


class CameraEventRequest(BaseModel):
    event_type: str  # GUEST_COUNT_UPDATED, GUESTS_LEFT, TABLE_EMPTY
    table_id: str
    guest_count: Optional[int] = None
    camera_id: Optional[str] = "CAM_01"
    confidence_score: Optional[float] = 0.95


@router.get("/billing/session/{session_id}")
def get_billing_session_contract(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 6 Billing Integration Contract.
    """
    return BillingIntegrationService.get_billing_session_contract(db, session_id)


@router.post("/camera/event")
def handle_camera_ai_event(
    req: CameraEventRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 7 Camera AI Interface Contract.
    CRITICAL RULE 33: Camera AI signals (GUESTS_LEFT / TABLE_EMPTY) MUST set table status to CLEANING_REQUIRED.
    Camera AI MUST NEVER directly make a table AVAILABLE.
    """
    table = db.query(Table).filter(Table.id == req.table_id).first()
    if not table:
        raise HTTPException(status_code=404, detail="Table not found.")

    old_status = table.status

    if req.event_type in ["GUESTS_LEFT", "TABLE_EMPTY"]:
        # Rule 33 Enforcement: Set table status to CLEANING_REQUIRED
        table.status = "Cleaning Required"
        db.commit()

        # Generate alert for cleaning staff
        AlertService.create_or_update_alert(
            db=db,
            restaurant_id=table.restaurant_id,
            alert_type="CLEANING_REQUIRED",
            priority="ATTENTION",
            title=f"Camera AI Alert: Table {table.table_number} Vacated",
            message=f"Camera {req.camera_id} detected guests departed from Table {table.table_number}. Sanitization required.",
            related_table_id=table.id,
        )

        # Audit log
        audit = AuditLog(
            restaurant_id=table.restaurant_id,
            user_id=current_user.id,
            action="CAMERA_AI_GUESTS_LEFT",
            entity_type="Table",
            entity_id=table.id,
            old_value=old_status,
            new_value="Cleaning Required",
            reason=f"Camera AI signal '{req.event_type}' (Confidence: {req.confidence_score})",
        )
        db.add(audit)
        db.commit()

        return {
            "status": "success",
            "message": f"Camera AI event '{req.event_type}' processed. Table {table.table_number} marked as 'Cleaning Required'.",
            "table_id": table.id,
            "new_status": table.status,
            "rule_33_enforced": True,
        }

    elif req.event_type == "GUEST_COUNT_UPDATED":
        if req.guest_count is not None:
            table.capacity = req.guest_count
            db.commit()

        return {
            "status": "success",
            "message": f"Camera AI updated guest count for Table {table.table_number} to {req.guest_count} Pax.",
            "table_id": table.id,
            "guest_count": req.guest_count,
        }

    return {"status": "ignored", "message": f"Event '{req.event_type}' recorded."}


@router.get("/inventory/order-completed-contract/{order_id}")
def get_inventory_order_contract(
    order_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 8 Inventory Integration Contract.
    Provides completed order ingredient usage payload for inventory deduction.
    """
    from app.models.order import Order
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    item_mappings = [
        {
            "dish_id": item.dish_id,
            "dish_name": item.dish_name_snapshot or (item.dish.name if item.dish else "Dish"),
            "quantity_served": item.quantity,
            "confirmed_price": item.unit_price_snapshot or item.unit_price,
        }
        for item in order.items
    ]

    return {
        "status": "success",
        "order_id": order.id,
        "restaurant_id": order.restaurant_id,
        "completed_at": order.completed_at.isoformat() if order.completed_at else None,
        "inventory_consumption_payload": item_mappings,
    }


@router.get("/analytics/operational-data")
def get_ai_analytics_data_contract(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 9 AI Analytics Integration Contract.
    Provides operational metrics for demand forecasting & bottleneck analysis.
    """
    from app.models.order import Order
    orders = db.query(Order).limit(100).all()

    analytics_payload = [
        {
            "order_id": o.id,
            "table_number": o.table.table_number if o.table else "N/A",
            "total_amount": o.total_amount,
            "status": o.status,
            "guest_count": o.guest_count or 2,
            "created_at": o.created_at.isoformat() if o.created_at else None,
            "accepted_at": o.accepted_at.isoformat() if o.accepted_at else None,
            "ready_at": o.ready_at.isoformat() if o.ready_at else None,
        }
        for o in orders
    ]

    return {
        "status": "success",
        "sample_records_count": len(analytics_payload),
        "data": analytics_payload,
    }
