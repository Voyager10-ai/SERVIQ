from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field


class CashPaymentRequest(BaseModel):
    bill_id: str
    cash_received: float = Field(..., gt=0, description="Cash received from customer")
    idempotency_key: Optional[str] = None


class UPIPaymentRequest(BaseModel):
    bill_id: str
    vpa: Optional[str] = "serviq.restaurant@upi"
    idempotency_key: Optional[str] = None


class CardPaymentRequest(BaseModel):
    bill_id: str
    idempotency_key: Optional[str] = None


class PaymentVerifyRequest(BaseModel):
    provider_transaction_id: Optional[str] = None


class PaymentResponse(BaseModel):
    id: str
    restaurant_id: str
    bill_id: str
    session_id: str
    payment_reference: str
    payment_method: str
    amount: float
    currency: str
    status: str
    provider: str
    provider_transaction_id: Optional[str] = None
    failure_reason: Optional[str] = None
    cash_received: Optional[float] = None
    change_given: Optional[float] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaymentSummaryMetrics(BaseModel):
    total_payments_today: float
    successful_count: int
    pending_count: int
    failed_count: int
    upi_total: float
    cash_total: float
    card_total: float
