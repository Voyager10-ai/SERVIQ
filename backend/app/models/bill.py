import uuid
from datetime import datetime, timezone
from typing import Optional, List

from sqlalchemy import String, Float, Integer, DateTime, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Bill(Base):
    __tablename__ = "bills"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    restaurant_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), index=True
    )
    branch_id: Mapped[Optional[str]] = mapped_column(
        String(36), nullable=True, index=True
    )
    table_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tables.id", ondelete="CASCADE"), index=True
    )
    session_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("table_sessions.id", ondelete="CASCADE"), index=True
    )

    bill_number: Mapped[str] = mapped_column(
        String(100), unique=True, index=True
    )

    subtotal: Mapped[float] = mapped_column(Float, default=0.0)

    discount_type: Mapped[str] = mapped_column(String(20), default="NONE")  # PERCENTAGE, FIXED_AMOUNT, NONE
    discount_value: Mapped[float] = mapped_column(Float, default=0.0)
    discount_amount: Mapped[float] = mapped_column(Float, default=0.0)
    discount_reason: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    service_charge_rate: Mapped[float] = mapped_column(Float, default=0.0)
    service_charge_amount: Mapped[float] = mapped_column(Float, default=0.0)

    taxable_amount: Mapped[float] = mapped_column(Float, default=0.0)
    tax_rate: Mapped[float] = mapped_column(Float, default=0.0)
    tax_amount: Mapped[float] = mapped_column(Float, default=0.0)
    tax_breakdown: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    rounding_amount: Mapped[float] = mapped_column(Float, default=0.0)
    grand_total: Mapped[float] = mapped_column(Float, default=0.0)

    currency: Mapped[str] = mapped_column(String(10), default="INR")

    status: Mapped[str] = mapped_column(
        String(30), default="GENERATED", index=True
    )  # DRAFT, GENERATED, PAYMENT_PENDING, PARTIALLY_PAID, PAID, CANCELLED, REFUNDED

    cancellation_reason: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    version: Mapped[int] = mapped_column(Integer, default=1)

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

    restaurant: Mapped["Restaurant"] = relationship("Restaurant", backref="bills")
    table: Mapped["Table"] = relationship("Table", backref="bills")
    session: Mapped["TableSession"] = relationship("TableSession", backref="bills")
    creator: Mapped[Optional["User"]] = relationship("User", foreign_keys=[created_by])

    items: Mapped[List["BillItem"]] = relationship("BillItem", back_populates="bill", cascade="all, delete-orphan")
