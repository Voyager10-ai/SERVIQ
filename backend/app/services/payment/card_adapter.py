from typing import Dict, Any, Optional
from app.services.payment.payment_gateway import PaymentGateway


class CardTerminalAdapter(PaymentGateway):
    def create_payment(
        self,
        bill_id: str,
        amount: float,
        currency: str,
        idempotency_key: Optional[str] = None,
        extra_data: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        pay_ref = extra_data.get("payment_reference", f"PAY-CARD-{bill_id[:8]}") if extra_data else f"PAY-CARD-{bill_id[:8]}"

        return {
            "status": "PROCESSING",
            "provider": "TERMINAL",
            "provider_transaction_id": f"pos_card_tx_{pay_ref}",
            "message": "Card payment dispatched to POS reader terminal."
        }

    def verify_payment(
        self,
        payment_reference: str,
        provider_transaction_id: Optional[str] = None
    ) -> Dict[str, Any]:
        return {"status": "SUCCESS", "verified": True}

    def get_payment_status(self, payment_reference: str) -> Dict[str, Any]:
        return {"status": "SUCCESS"}
