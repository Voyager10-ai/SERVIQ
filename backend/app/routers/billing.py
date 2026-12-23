from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from datetime import datetime, timezone, timedelta
from sqlalchemy import desc, func

from app.database import get_db
from app.models.user import User
from app.models.restaurant import Restaurant
from app.models.table import Table
from app.models.table_session import TableSession
from app.models.bill import Bill
from app.models.bill_item import BillItem
from app.models.tax_setting import TaxSetting
from app.models.audit_log import AuditLog
from app.routers.auth import get_current_user
from app.services.billing_calculation_service import BillingCalculationService
from app.services.tax_calculation_service import TaxCalculationService
from app.services.notification_service import NotificationService
from app.services.websocket_service import ws_manager
from app.schemas.billing import (
    BillPreviewRequest,
    BillGenerateRequest,
    BillDiscountRequest,
    BillCancelRequest,
    TaxSettingCreate,
    TaxSettingUpdate,
    TaxSettingResponse,
    BillResponse
)

router = APIRouter(prefix="/billing", tags=["Billing Engine"])


def get_user_restaurant_id(current_user: User, db: Session) -> str:
    if current_user.restaurant_id:
        return current_user.restaurant_id
    r = db.query(Restaurant).filter(Restaurant.user_id == current_user.id).first()
    if not r:
        r = db.query(Restaurant).first()
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active restaurant found.")
    return r.id


def format_bill_dict(bill: Bill) -> dict:
    table_num = bill.table.table_number if bill.table else "N/A"
    creator_name = bill.creator.full_name if bill.creator else "Staff"

    items_formatted = []
    for item in bill.items:
        items_formatted.append({
            "id": item.id,
            "bill_id": item.bill_id,
            "order_id": item.order_id,
            "order_item_id": item.order_item_id,
            "dish_id": item.dish_id,
            "dish_name_snapshot": item.dish_name_snapshot,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
            "subtotal": item.subtotal,
            "discount_amount": item.discount_amount,
            "taxable_amount": item.taxable_amount,
            "tax_amount": item.tax_amount,
            "total_amount": item.total_amount,
        })

    return {
        "id": bill.id,
        "restaurant_id": bill.restaurant_id,
        "branch_id": bill.branch_id,
        "table_id": bill.table_id,
        "table_number": table_num,
        "session_id": bill.session_id,
        "bill_number": bill.bill_number,
        "subtotal": bill.subtotal,
        "discount_type": bill.discount_type,
        "discount_value": bill.discount_value,
        "discount_amount": bill.discount_amount,
        "discount_reason": bill.discount_reason,
        "service_charge_rate": bill.service_charge_rate,
        "service_charge_amount": bill.service_charge_amount,
        "taxable_amount": bill.taxable_amount,
        "tax_rate": bill.tax_rate,
        "tax_amount": bill.tax_amount,
        "tax_breakdown": bill.tax_breakdown,
        "rounding_amount": bill.rounding_amount,
        "grand_total": bill.grand_total,
        "currency": bill.currency,
        "status": bill.status,
        "cancellation_reason": bill.cancellation_reason,
        "version": bill.version,
        "created_by": bill.created_by,
        "created_by_name": creator_name,
        "created_at": bill.created_at.isoformat() if bill.created_at else None,
        "updated_at": bill.updated_at.isoformat() if bill.updated_at else None,
        "items": items_formatted
    }


# ─── 1. Bill Preview Endpoint ─────────────────────────────────

@router.post("/preview")
def preview_bill(
    req: BillPreviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Preview bill calculations for a table session without saving."""
    restaurant_id = get_user_restaurant_id(current_user, db)

    try:
        calc = BillingCalculationService.calculate_session_bill(
            db=db,
            session_id=req.session_id,
            discount_type=req.discount_type or "NONE",
            discount_value=req.discount_value or 0.0,
            discount_reason=req.discount_reason,
            service_charge_rate=req.service_charge_rate or 0.0,
            allow_unresolved_override=req.allow_unresolved_override or False
        )
        return {"status": "success", "preview": calc}
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# ─── 2. Bill Generation Endpoint ──────────────────────────────

@router.post("/bills")
def generate_bill(
    req: BillGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generates an atomic, duplicate-protected bill for a table session."""
    restaurant_id = get_user_restaurant_id(current_user, db)

    try:
        bill = BillingCalculationService.generate_bill(
            db=db,
            session_id=req.session_id,
            created_by_user_id=current_user.id,
            discount_type=req.discount_type or "NONE",
            discount_value=req.discount_value or 0.0,
            discount_reason=req.discount_reason,
            service_charge_rate=req.service_charge_rate or 0.0,
            allow_unresolved_override=req.allow_unresolved_override or False
        )

        formatted = format_bill_dict(bill)

        # Broadcast real-time WebSocket event
        try:
            ws_manager.broadcast_sync({
                "event": "BILL_GENERATED",
                "bill_id": bill.id,
                "bill_number": bill.bill_number,
                "session_id": bill.session_id,
                "table_id": bill.table_id,
                "table_number": formatted["table_number"],
                "grand_total": bill.grand_total,
                "currency": bill.currency,
                "status": bill.status
            })
        except Exception as e:
            print("WebSocket broadcast exception:", e)

        return {"status": "success", "bill": formatted}

    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# ─── 3. Single Bill Details ───────────────────────────────────

@router.get("/bills/{bill_id}")
def get_bill_detail(
    bill_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve single bill details."""
    restaurant_id = get_user_restaurant_id(current_user, db)
    bill = db.query(Bill).filter(Bill.id == bill_id, Bill.restaurant_id == restaurant_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found.")

    return {"status": "success", "bill": format_bill_dict(bill)}


@router.get("/bills/{bill_id}/pdf")
def generate_bill_pdf(
    bill_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generate official PDF invoice document for bill formatted in INR."""
    from app.services.pdf_service import PDFService

    restaurant_id = get_user_restaurant_id(current_user, db)
    bill = db.query(Bill).filter(Bill.id == bill_id, Bill.restaurant_id == restaurant_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found.")

    pdf_url = PDFService.generate_bill_pdf_from_bill(db, bill)

    return {
        "status": "success",
        "bill_id": bill.id,
        "bill_number": bill.bill_number,
        "pdf_url": pdf_url
    }


# ─── 4. Bill History List Endpoint ────────────────────────────

@router.get("/bills")
def list_bills(
    status_filter: Optional[str] = Query(None, alias="status"),
    table_id: Optional[str] = Query(None),
    bill_number: Optional[str] = Query(None),
    date: Optional[str] = Query(None, description="Format YYYY-MM-DD"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Filterable, paginated bill history list."""
    restaurant_id = get_user_restaurant_id(current_user, db)

    query = db.query(Bill).filter(Bill.restaurant_id == restaurant_id)

    if status_filter:
        query = query.filter(Bill.status == status_filter)

    if table_id:
        query = query.filter(Bill.table_id == table_id)

    if bill_number:
        query = query.filter(Bill.bill_number.ilike(f"%{bill_number}%"))

    if date:
        try:
            target_date = datetime.strptime(date, "%Y-%m-%d").date()
            query = query.filter(func.date(Bill.created_at) == target_date)
        except ValueError:
            pass

    total_count = query.count()
    bills = query.order_by(desc(Bill.created_at)).offset(offset).limit(limit).all()

    return {
        "status": "success",
        "total": total_count,
        "limit": limit,
        "offset": offset,
        "bills": [format_bill_dict(b) for b in bills]
    }


# ─── 5. Bill Cancellation Endpoint ───────────────────────────

@router.post("/bills/{bill_id}/cancel")
def cancel_bill(
    bill_id: str,
    req: BillCancelRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Cancel a generated bill with a required reason. Permission restricted."""
    if current_user.role not in ["manager", "admin", "owner"]:
        raise HTTPException(status_code=403, detail="Bill cancellation requires manager privileges.")

    restaurant_id = get_user_restaurant_id(current_user, db)
    bill = db.query(Bill).filter(Bill.id == bill_id, Bill.restaurant_id == restaurant_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found.")

    if bill.status in ["PAID", "CANCELLED"]:
        raise HTTPException(status_code=400, detail=f"Bill is already in '{bill.status}' status and cannot be cancelled.")

    old_status = bill.status
    bill.status = "CANCELLED"
    bill.cancellation_reason = req.reason
    db.commit()

    # Log Audit
    audit = AuditLog(
        user_id=current_user.id,
        action="BILL_CANCELLED",
        entity_type="Bill",
        entity_id=bill.id,
        old_value=old_status,
        new_value=f"CANCELLED — Reason: {req.reason}"
    )
    db.add(audit)
    db.commit()

    # Broadcast WS event
    try:
        ws_manager.broadcast_sync({
            "event": "BILL_CANCELLED",
            "bill_id": bill.id,
            "bill_number": bill.bill_number,
            "session_id": bill.session_id,
            "reason": req.reason
        })
    except Exception as e:
        print("WS broadcast exception:", e)

    return {
        "status": "success",
        "message": f"Bill {bill.bill_number} cancelled successfully.",
        "bill": format_bill_dict(bill)
    }


# ─── 6. Bill Discount Application Endpoint ────────────────────

@router.post("/bills/{bill_id}/discount")
def apply_bill_discount(
    bill_id: str,
    req: BillDiscountRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Apply or modify discount on an existing non-paid bill."""
    restaurant_id = get_user_restaurant_id(current_user, db)
    bill = db.query(Bill).filter(Bill.id == bill_id, Bill.restaurant_id == restaurant_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found.")

    if bill.status in ["PAID", "CANCELLED"]:
        raise HTTPException(status_code=400, detail=f"Cannot modify discount on '{bill.status}' bill.")

    # Re-calculate with new discount
    calc = BillingCalculationService.calculate_session_bill(
        db=db,
        session_id=bill.session_id,
        discount_type=req.discount_type,
        discount_value=req.discount_value,
        discount_reason=req.discount_reason,
        service_charge_rate=bill.service_charge_rate,
        allow_unresolved_override=True
    )

    old_total = bill.grand_total

    bill.discount_type = calc["discount_type"]
    bill.discount_value = calc["discount_value"]
    bill.discount_amount = calc["discount_amount"]
    bill.discount_reason = calc["discount_reason"]
    bill.taxable_amount = calc["taxable_amount"]
    bill.tax_amount = calc["tax_amount"]
    bill.tax_breakdown = calc["tax_breakdown"]
    bill.rounding_amount = calc["rounding_amount"]
    bill.grand_total = calc["grand_total"]
    bill.version += 1

    audit = AuditLog(
        user_id=current_user.id,
        action="BILL_DISCOUNT_APPLIED",
        entity_type="Bill",
        entity_id=bill.id,
        old_value=f"Total: {bill.currency} {old_total}",
        new_value=f"Discount: {req.discount_type} {req.discount_value} — New Total: {bill.currency} {bill.grand_total}"
    )
    db.add(audit)
    db.commit()

    return {"status": "success", "message": "Discount applied to bill successfully.", "bill": format_bill_dict(bill)}


# ─── 7. Tax Configuration Endpoints ────────────────────────────

@router.get("/taxes")
def get_tax_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve active tax settings for the restaurant."""
    restaurant_id = get_user_restaurant_id(current_user, db)
    taxes = TaxCalculationService.get_or_create_default_taxes(db, restaurant_id)
    return {
        "status": "success",
        "taxes": [
            {
                "id": t.id,
                "name": t.name,
                "rate": t.rate,
                "tax_type": t.tax_type,
                "is_active": t.is_active
            }
            for t in taxes
        ]
    }


@router.post("/taxes")
def create_or_update_tax_setting(
    req: TaxSettingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new tax setting or update existing by name."""
    if current_user.role not in ["manager", "admin", "owner"]:
        raise HTTPException(status_code=403, detail="Tax configuration requires manager privileges.")

    restaurant_id = get_user_restaurant_id(current_user, db)

    existing = db.query(TaxSetting).filter(
        TaxSetting.restaurant_id == restaurant_id,
        TaxSetting.name.ilike(req.name)
    ).first()

    if existing:
        existing.rate = req.rate
        existing.tax_type = req.tax_type or "PERCENTAGE"
        existing.is_active = req.is_active if req.is_active is not None else True
        db.commit()
        db.refresh(existing)
        tax = existing
    else:
        tax = TaxSetting(
            restaurant_id=restaurant_id,
            name=req.name,
            rate=req.rate,
            tax_type=req.tax_type or "PERCENTAGE",
            is_active=req.is_active if req.is_active is not None else True
        )
        db.add(tax)
        db.commit()
        db.refresh(tax)

    return {
        "status": "success",
        "tax": {
            "id": tax.id,
            "name": tax.name,
            "rate": tax.rate,
            "tax_type": tax.tax_type,
            "is_active": tax.is_active
        }
    }


# ─── 8. Manager Billing Summary Dashboard Metrics ──────────────

@router.get("/dashboard-summary")
def get_billing_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Manager billing summary metrics: Billed Today, Pending Bills, Avg Bill, Cancelled Bills."""
    restaurant_id = get_user_restaurant_id(current_user, db)

    today = datetime.now(timezone.utc).date()

    # Billed today
    today_bills = db.query(Bill).filter(
        Bill.restaurant_id == restaurant_id,
        func.date(Bill.created_at) == today,
        Bill.status != "CANCELLED"
    ).all()

    total_billed_today = sum(b.grand_total for b in today_bills)
    bills_count_today = len(today_bills)
    avg_bill = round(total_billed_today / bills_count_today, 2) if bills_count_today > 0 else 0.0

    # Pending payment
    pending_bills = db.query(Bill).filter(
        Bill.restaurant_id == restaurant_id,
        Bill.status.in_(["GENERATED", "PAYMENT_PENDING"])
    ).order_by(desc(Bill.created_at)).all()

    # Cancelled today
    cancelled_today = db.query(Bill).filter(
        Bill.restaurant_id == restaurant_id,
        func.date(Bill.created_at) == today,
        Bill.status == "CANCELLED"
    ).count()

    return {
        "status": "success",
        "summary": {
            "total_billed_today": round(total_billed_today, 2),
            "bills_generated_today": bills_count_today,
            "average_bill_value": avg_bill,
            "pending_bills_count": len(pending_bills),
            "cancelled_bills_today": cancelled_today,
            "pending_bills": [format_bill_dict(b) for b in pending_bills[:10]]
        }
    }
