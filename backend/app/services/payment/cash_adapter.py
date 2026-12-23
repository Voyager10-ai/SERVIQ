from typing import Dict, Any, Optional
from app.services.payment.payment_gateway import PaymentGateway


class CashPaymentAdapter(PaymentGateway):
    def create_payment(
        self,
        bill_id: str,
        amount: float,
        currency: str,
        idempotency_key: Optional[str] = None,
        extra_data: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        cash_received = extra_data.get("cash_received", amount) if extra_data else amount

        if cash_received < amount:
            raise ValueError(f"Insufficient cash received ({currency} {cash_received:.2f}). Required: {currency} {amount:.2f}.")

        change_given = round(cash_received - amount, 2)

        return {
            "status": "SUCCESS",
            "provider": "CASH",
            "provider_transaction_id": f"CASH-{bill_id[:8]}",
            "cash_received": cash_received,
            "change_given": change_given,
            "message": "Cash payment processed successfully."
        }

    def verify_payment(
        self,
        payment_reference: str,
        provider_transaction_id: Optional[str] = None
    ) -> Dict[str, Any]:
        return {"status": "SUCCESS", "verified": True}

    def get_payment_status(self, payment_reference: str) -> Dict[str, Any]:
        return {"status": "SUCCESS"}
