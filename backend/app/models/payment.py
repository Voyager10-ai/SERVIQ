import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import String, Float, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    restaurant_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), index=True
    )
    branch_id: Mapped[Optional[str]] = mapped_column(
        String(36), nullable=True, index=True
    )
    bill_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("bills.id", ondelete="CASCADE"), index=True
    )
    session_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("table_sessions.id", ondelete="CASCADE"), index=True
    )

    payment_reference: Mapped[str] = mapped_column(
        String(100), unique=True, index=True
    )  # e.g., PAY-2026-000845

    payment_method: Mapped[str] = mapped_column(
        String(30), default="UPI", index=True
    )  # UPI, CASH, CARD

    amount: Mapped[float] = mapped_column(Float, default=0.0)
    currency: Mapped[str] = mapped_column(String(10), default="INR")

    status: Mapped[str] = mapped_column(
        String(30), default="PENDING", index=True
    )  # PENDING, PROCESSING, SUCCESS, FAILED, CANCELLED, REFUNDED

    provider: Mapped[str] = mapped_column(String(50), default="CASH")  # CASH, RAZORPAY, TERMINAL
    provider_transaction_id: Mapped[Optional[str]] = mapped_column(
        String(100), unique=True, nullable=True, index=True
    )
    failure_reason: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    cash_received: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    change_given: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    idempotency_key: Mapped[Optional[str]] = mapped_column(
        String(100), unique=True, nullable=True, index=True
    )

    created_by: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    restaurant: Mapped["Restaurant"] = relationship("Restaurant", backref="payments")
    bill: Mapped["Bill"] = relationship("Bill", backref="payments")
    session: Mapped["TableSession"] = relationship("TableSession", backref="payments")
    creator: Mapped[Optional["User"]] = relationship("User", foreign_keys=[created_by])
