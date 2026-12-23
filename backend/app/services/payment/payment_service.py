import uuid
from typing import Optional, Dict, Any, Tuple, List
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import desc, func

from app.models.bill import Bill
from app.models.payment import Payment
from app.models.table_session import TableSession
from app.models.table import Table
from app.models.audit_log import AuditLog
from app.services.payment.cash_adapter import CashPaymentAdapter
from app.services.payment.upi_adapter import RazorpayUPIAdapter
from app.services.payment.card_adapter import CardTerminalAdapter
from app.services.notification_service import NotificationService
from app.services.websocket_service import ws_manager


class PaymentService:

    @staticmethod
    def generate_payment_reference(db: Session, restaurant_id: str) -> str:
        """Generate unique payment reference (e.g., PAY-2026-000845)."""
        current_year = datetime.now(timezone.utc).year
        last_pay = (
            db.query(Payment)
            .filter(Payment.restaurant_id == restaurant_id)
            .order_by(desc(Payment.created_at))
            .first()
        )
        if last_pay and last_pay.payment_reference:
            try:
                parts = last_pay.payment_reference.split("-")
                seq = int(parts[-1]) + 1
            except (ValueError, IndexError):
                seq = 100
        else:
            seq = 100

        return f"PAY-{current_year}-{seq:06d}"

    @staticmethod
    def get_outstanding_amount(db: Session, bill_id: str) -> Tuple[float, float, float]:
        """Calculates (grand_total, total_paid, outstanding_amount).
        Only successful payments reduce the outstanding balance."""
        bill = db.query(Bill).filter(Bill.id == bill_id).first()
        if not bill:
            raise ValueError("Bill not found.")

        successful_payments = (
            db.query(Payment)
            .filter(Payment.bill_id == bill_id, Payment.status == "SUCCESS")
            .all()
        )

        total_paid = sum(p.amount for p in successful_payments)
        total_paid = round(total_paid, 2)
        grand_total = round(bill.grand_total, 2)
        outstanding = round(max(0.0, grand_total - total_paid), 2)

        return grand_total, total_paid, outstanding

    @staticmethod
    def create_payment_attempt(
        db: Session,
        bill_id: str,
        payment_method: str,
        created_by_user_id: Optional[str] = None,
        cash_received: Optional[float] = None,
        idempotency_key: Optional[str] = None
    ) -> Dict[str, Any]:
        """Server-side payment processing orchestrator."""
        bill = db.query(Bill).filter(Bill.id == bill_id).first()
        if not bill:
            raise ValueError("Bill not found.")

        if bill.status in ["PAID", "CANCELLED"]:
            raise ValueError(f"Bill #{bill.bill_number} is already '{bill.status}' and cannot accept payments.")

        # Check Idempotency Key
        if idempotency_key:
            existing_pay = db.query(Payment).filter(Payment.idempotency_key == idempotency_key).first()
            if existing_pay:
                return {
                    "payment": existing_pay,
                    "outstanding_amount": PaymentService.get_outstanding_amount(db, bill_id)[2]
                }

        grand_total, total_paid, outstanding = PaymentService.get_outstanding_amount(db, bill_id)

        if outstanding <= 0:
            raise ValueError("This bill is already fully paid.")

        # Payment reference
        pay_ref = PaymentService.generate_payment_reference(db, bill.restaurant_id)

        # Select Gateway Adapter
        method_upper = payment_method.upper()
        extra_data = {
            "payment_reference": pay_ref,
            "bill_number": bill.bill_number,
            "restaurant_name": bill.restaurant.restaurant_name if bill.restaurant else "ServIQ",
            "cash_received": cash_received if cash_received is not None else outstanding
        }

        if method_upper == "CASH":
            adapter = CashPaymentAdapter()
            payment_amount = outstanding  # For cash, payment amount is outstanding balance
        elif method_upper == "UPI":
            adapter = RazorpayUPIAdapter()
            payment_amount = outstanding
        elif method_upper == "CARD":
            adapter = CardTerminalAdapter()
            payment_amount = outstanding
        else:
            raise ValueError(f"Unsupported payment method: {payment_method}")

        # Delegate execution to adapter
        adapter_res = adapter.create_payment(
            bill_id=bill.id,
            amount=payment_amount,
            currency=bill.currency,
            idempotency_key=idempotency_key,
            extra_data=extra_data
        )

        status_res = adapter_res.get("status", "PENDING")
        provider_name = adapter_res.get("provider", method_upper)
        provider_tx_id = adapter_res.get("provider_transaction_id", f"{provider_name}-{pay_ref}")

        # Record Payment model entry
        payment = Payment(
            restaurant_id=bill.restaurant_id,
            branch_id=bill.branch_id,
            bill_id=bill.id,
            session_id=bill.session_id,
            payment_reference=pay_ref,
            payment_method=method_upper,
            amount=payment_amount,
            currency=bill.currency,
            status=status_res,
            provider=provider_name,
            provider_transaction_id=provider_tx_id,
            cash_received=adapter_res.get("cash_received"),
            change_given=adapter_res.get("change_given"),
            idempotency_key=idempotency_key,
            created_by=created_by_user_id,
            completed_at=datetime.now(timezone.utc) if status_res == "SUCCESS" else None
        )
        db.add(payment)
        db.flush()

        # Handle Payment SUCCESS state transitions
        if status_res == "SUCCESS":
            PaymentService._apply_successful_payment_transitions(db, bill, payment, created_by_user_id)

        db.commit()
        db.refresh(payment)

        return {
            "payment": payment,
            "adapter_data": adapter_res,
            "outstanding_amount": PaymentService.get_outstanding_amount(db, bill_id)[2]
        }

    @staticmethod
    def _apply_successful_payment_transitions(
        db: Session,
        bill: Bill,
        payment: Payment,
        user_id: Optional[str]
    ):
        """Apply state transitions when payment succeeds:
        - Update Bill status (PAID or PARTIALLY_PAID)
        - If PAID: Close TableSession and set Table status to 'Cleaning Required'
        - Create Audit Trail and broadcast WebSocket events
        """
        grand_total, total_paid, outstanding = PaymentService.get_outstanding_amount(db, bill.id)

        # Include this new payment in calculated total
        new_total_paid = round(total_paid + payment.amount, 2)
        new_outstanding = round(max(0.0, grand_total - new_total_paid), 2)

        if new_outstanding <= 0:
            bill.status = "PAID"
        else:
            bill.status = "PARTIALLY_PAID"

        session = db.query(TableSession).filter(TableSession.id == bill.session_id).first()
        table_num = "N/A"

        if session:
            table_num = session.table.table_number if session.table else "N/A"

            if bill.status == "PAID":
                session.status = "CLOSED"
                session.closed_at = datetime.now(timezone.utc)

                # Set Table status to 'Cleaning Required' (Preserving Phase 5 rules)
                table = db.query(Table).filter(Table.id == bill.table_id).first()
                if table:
                    table.status = "Cleaning Required"

                # Mark all active orders for this table session as Completed so KDS clears them
                from app.models.order import Order
                active_orders = db.query(Order).filter(
                    Order.table_id == bill.table_id,
                    Order.status != "Cancelled"
                ).all()
                for o in active_orders:
                    o.status = "Completed"
                    o.completed_at = datetime.now(timezone.utc)

        # Log Audit
        audit = AuditLog(
            user_id=user_id or "system",
            action="PAYMENT_SUCCESS",
            entity_type="Payment",
            entity_id=payment.id,
            old_value=f"Bill #{bill.bill_number} PAYMENT_PENDING",
            new_value=f"Method: {payment.payment_method}, Ref: {payment.payment_reference}, Paid: {bill.currency} {payment.amount}, Bill Status: {bill.status}"
        )
        db.add(audit)

        # Broadcast WebSocket notification
        try:
            ws_manager.broadcast_sync({
                "event": "PAYMENT_SUCCESS",
                "payment_id": payment.id,
                "payment_reference": payment.payment_reference,
                "bill_id": bill.id,
                "bill_number": bill.bill_number,
                "table_number": table_num,
                "amount": payment.amount,
                "currency": payment.currency,
                "method": payment.payment_method,
                "bill_status": bill.status,
                "table_status": "Cleaning Required" if bill.status == "PAID" else "Occupied"
            })
        except Exception as e:
            print("WS Payment broadcast exception:", e)

    @staticmethod
    def verify_and_settle_payment(
        db: Session,
        payment_id: str,
        user_id: Optional[str] = None
    ) -> Payment:
        """Confirms and verifies a pending/processing payment attempt."""
        payment = db.query(Payment).filter(Payment.id == payment_id).first()
        if not payment:
            raise ValueError("Payment record not found.")

        if payment.status == "SUCCESS":
            return payment

        bill = db.query(Bill).filter(Bill.id == payment.bill_id).first()
        if not bill:
            raise ValueError("Associated bill not found.")

        payment.status = "SUCCESS"
        payment.completed_at = datetime.now(timezone.utc)

        PaymentService._apply_successful_payment_transitions(db, bill, payment, user_id)

        db.commit()
        db.refresh(payment)
        return payment
