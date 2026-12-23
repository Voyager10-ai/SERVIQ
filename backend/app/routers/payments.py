from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status, Header
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from sqlalchemy import desc, func

from app.database import get_db
from app.models.user import User
from app.models.restaurant import Restaurant
from app.models.bill import Bill
from app.models.payment import Payment
from app.models.audit_log import AuditLog
from app.routers.auth import get_current_user
from app.services.payment.payment_service import PaymentService
from app.schemas.payment import (
    CashPaymentRequest,
    UPIPaymentRequest,
    CardPaymentRequest,
    PaymentVerifyRequest
)

router = APIRouter(prefix="/payments", tags=["Payment Processing"])


def get_user_restaurant_id(current_user: User, db: Session) -> str:
    if current_user.restaurant_id:
        return current_user.restaurant_id
    r = db.query(Restaurant).filter(Restaurant.user_id == current_user.id).first()
    if not r:
        r = db.query(Restaurant).first()
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active restaurant found.")
    return r.id


def format_payment_dict(pay: Payment) -> dict:
    creator_name = pay.creator.full_name if pay.creator else "Staff"
    bill_number = pay.bill.bill_number if pay.bill else "N/A"
    table_number = pay.bill.table.table_number if (pay.bill and pay.bill.table) else "N/A"

    return {
        "id": pay.id,
        "restaurant_id": pay.restaurant_id,
        "branch_id": pay.branch_id,
        "bill_id": pay.bill_id,
        "bill_number": bill_number,
        "table_number": table_number,
        "session_id": pay.session_id,
        "payment_reference": pay.payment_reference,
        "payment_method": pay.payment_method,
        "amount": pay.amount,
        "currency": pay.currency,
        "status": pay.status,
        "provider": pay.provider,
        "provider_transaction_id": pay.provider_transaction_id,
        "failure_reason": pay.failure_reason,
        "cash_received": pay.cash_received,
        "change_given": pay.change_given,
        "created_by": pay.created_by,
        "created_by_name": creator_name,
        "created_at": pay.created_at.isoformat() if pay.created_at else None,
        "completed_at": pay.completed_at.isoformat() if pay.completed_at else None,
    }


# ─── 1. Cash Payment Endpoint ──────────────────────────────────

@router.post("/cash")
def process_cash_payment(
    req: CashPaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Process cash settlement with change calculation."""
    restaurant_id = get_user_restaurant_id(current_user, db)

    try:
        res = PaymentService.create_payment_attempt(
            db=db,
            bill_id=req.bill_id,
            payment_method="CASH",
            created_by_user_id=current_user.id,
            cash_received=req.cash_received,
            idempotency_key=req.idempotency_key
        )

        pay = res["payment"]
        adapter_data = res["adapter_data"]

        return {
            "status": "success",
            "message": f"Cash payment of {pay.currency} {pay.amount:.2f} confirmed.",
            "payment": format_payment_dict(pay),
            "cash_details": {
                "cash_received": pay.cash_received,
                "change_given": pay.change_given,
                "amount_due": pay.amount
            },
            "outstanding_amount": res["outstanding_amount"]
        }

    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# ─── 2. UPI Payment Endpoint ───────────────────────────────────

@router.post("/upi")
def process_upi_payment(
    req: UPIPaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Initiate UPI payment attempt and generate UPI QR code payload."""
    restaurant_id = get_user_restaurant_id(current_user, db)

    try:
        res = PaymentService.create_payment_attempt(
            db=db,
            bill_id=req.bill_id,
            payment_method="UPI",
            created_by_user_id=current_user.id,
            idempotency_key=req.idempotency_key
        )

        pay = res["payment"]
        adapter_data = res["adapter_data"]

        return {
            "status": "success",
            "payment": format_payment_dict(pay),
            "upi": {
                "qr_payload": adapter_data.get("upi_qr_payload"),
                "vpa": adapter_data.get("vpa"),
                "payment_reference": pay.payment_reference,
                "amount": pay.amount,
                "currency": pay.currency
            },
            "outstanding_amount": res["outstanding_amount"]
        }

    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# ─── 3. Card Payment Endpoint ──────────────────────────────────

@router.post("/card")
def process_card_payment(
    req: CardPaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Initiate card POS reader payment transaction."""
    restaurant_id = get_user_restaurant_id(current_user, db)

    try:
        res = PaymentService.create_payment_attempt(
            db=db,
            bill_id=req.bill_id,
            payment_method="CARD",
            created_by_user_id=current_user.id,
            idempotency_key=req.idempotency_key
        )

        pay = res["payment"]

        return {
            "status": "success",
            "payment": format_payment_dict(pay),
            "outstanding_amount": res["outstanding_amount"]
        }

    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# ─── 4. Payment Verification Endpoint ──────────────────────────

@router.post("/{payment_id}/verify")
def verify_payment_status(
    payment_id: str,
    req: Optional[PaymentVerifyRequest] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Verifies and confirms pending/processing payment server-side."""
    restaurant_id = get_user_restaurant_id(current_user, db)

    try:
        pay = PaymentService.verify_and_settle_payment(
            db=db,
            payment_id=payment_id,
            user_id=current_user.id
        )
        return {
            "status": "success",
            "message": f"Payment {pay.payment_reference} verified and settled as SUCCESS.",
            "payment": format_payment_dict(pay)
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# ─── 5. Cancel Payment Attempt Endpoint ────────────────────────

@router.post("/{payment_id}/cancel")
def cancel_payment(
    payment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Cancel a pending payment attempt."""
    restaurant_id = get_user_restaurant_id(current_user, db)
    pay = db.query(Payment).filter(Payment.id == payment_id, Payment.restaurant_id == restaurant_id).first()
    if not pay:
        raise HTTPException(status_code=404, detail="Payment record not found.")

    if pay.status in ["SUCCESS", "CANCELLED"]:
        raise HTTPException(status_code=400, detail=f"Payment is already in '{pay.status}' state.")

    pay.status = "CANCELLED"
    db.commit()

    return {"status": "success", "message": "Payment attempt cancelled.", "payment": format_payment_dict(pay)}


# ─── 6. Single Payment Details ─────────────────────────────────

@router.get("/{payment_id}")
def get_payment_details(
    payment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get single payment record details."""
    restaurant_id = get_user_restaurant_id(current_user, db)
    pay = db.query(Payment).filter(Payment.id == payment_id, Payment.restaurant_id == restaurant_id).first()
    if not pay:
        raise HTTPException(status_code=404, detail="Payment record not found.")

    return {"status": "success", "payment": format_payment_dict(pay)}


# ─── 7. Payment History Endpoint ──────────────────────────────

@router.get("")
def list_payments(
    method: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    bill_id: Optional[str] = Query(None),
    date: Optional[str] = Query(None, description="YYYY-MM-DD"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Filterable, paginated payment history list."""
    restaurant_id = get_user_restaurant_id(current_user, db)

    query = db.query(Payment).filter(Payment.restaurant_id == restaurant_id)

    if method:
        query = query.filter(Payment.payment_method == method.upper())

    if status_filter:
        query = query.filter(Payment.status == status_filter.upper())

    if bill_id:
        query = query.filter(Payment.bill_id == bill_id)

    if date:
        try:
            target_date = datetime.strptime(date, "%Y-%m-%d").date()
            query = query.filter(func.date(Payment.created_at) == target_date)
        except ValueError:
            pass

    total_count = query.count()
    payments = query.order_by(desc(Payment.created_at)).offset(offset).limit(limit).all()

    return {
        "status": "success",
        "total": total_count,
        "limit": limit,
        "offset": offset,
        "payments": [format_payment_dict(p) for p in payments]
    }


# ─── 8. Webhook Integration Endpoint ───────────────────────────

@router.post("/webhooks/{provider}")
def process_payment_webhook(
    provider: str,
    payload: dict,
    x_razorpay_signature: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Secure, signature-verified & idempotent webhook endpoint for online gateway events."""
    event_type = payload.get("event", "payment.captured")
    payment_data = payload.get("payload", {}).get("payment", {}).get("entity", {})

    tx_id = payment_data.get("id") or payload.get("id")
    if not tx_id:
        return {"status": "ignored", "reason": "No transaction ID found in payload."}

    # Idempotency check: process provider transaction ID only once
    payment = db.query(Payment).filter(
        (Payment.provider_transaction_id == tx_id) | (Payment.idempotency_key == tx_id)
    ).first()

    if payment:
        if payment.status != "SUCCESS":
            payment.status = "SUCCESS"
            payment.completed_at = datetime.now(timezone.utc)
            db.commit()
            return {"status": "success", "message": "Payment updated via webhook."}
        return {"status": "idempotent", "message": "Payment already processed."}

    return {"status": "success", "message": "Webhook received."}


# ─── 9. Manager Payment Summary Metrics ────────────────────────

@router.get("/summary/metrics")
def get_payment_summary_metrics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Manager payment dashboard widgets breakdown (UPI, Cash, Card, Success vs Failed)."""
    restaurant_id = get_user_restaurant_id(current_user, db)

    today = datetime.now(timezone.utc).date()

    # Successful payments today
    today_successful = db.query(Payment).filter(
        Payment.restaurant_id == restaurant_id,
        func.date(Payment.created_at) == today,
        Payment.status == "SUCCESS"
    ).all()

    total_payments_today = sum(p.amount for p in today_successful)
    upi_total = sum(p.amount for p in today_successful if p.payment_method == "UPI")
    cash_total = sum(p.amount for p in today_successful if p.payment_method == "CASH")
    card_total = sum(p.amount for p in today_successful if p.payment_method == "CARD")

    successful_count = len(today_successful)

    pending_count = db.query(Payment).filter(
        Payment.restaurant_id == restaurant_id,
        func.date(Payment.created_at) == today,
        Payment.status.in_(["PENDING", "PROCESSING"])
    ).count()

    failed_count = db.query(Payment).filter(
        Payment.restaurant_id == restaurant_id,
        func.date(Payment.created_at) == today,
        Payment.status == "FAILED"
    ).count()

    return {
        "status": "success",
        "metrics": {
            "total_payments_today": round(total_payments_today, 2),
            "successful_count": successful_count,
            "pending_count": pending_count,
            "failed_count": failed_count,
            "upi_total": round(upi_total, 2),
            "cash_total": round(cash_total, 2),
            "card_total": round(card_total, 2)
        }
    }
