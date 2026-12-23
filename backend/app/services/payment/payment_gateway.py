from abc import ABC, abstractmethod
from typing import Dict, Any, Optional


class PaymentGateway(ABC):
    @abstractmethod
    def create_payment(
        self,
        bill_id: str,
        amount: float,
        currency: str,
        idempotency_key: Optional[str] = None,
        extra_data: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Creates a payment attempt or provider transaction."""
        pass

    @abstractmethod
    def verify_payment(
        self,
        payment_reference: str,
        provider_transaction_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """Verifies payment transaction status server-side."""
        pass

    @abstractmethod
    def get_payment_status(self, payment_reference: str) -> Dict[str, Any]:
        """Returns current payment status from provider."""
        pass
