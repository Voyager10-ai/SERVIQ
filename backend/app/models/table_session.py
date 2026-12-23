import uuid
from datetime import datetime, timezone
from typing import Optional, List

from sqlalchemy import String, Integer, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class TableSession(Base):
    __tablename__ = "table_sessions"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    restaurant_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), index=True
    )
    table_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tables.id", ondelete="CASCADE"), index=True
    )
    session_number: Mapped[int] = mapped_column(Integer, default=1000, index=True)
    status: Mapped[str] = mapped_column(
        String(30), default="OPEN"
    )  # OPEN, DINING, BILL_REQUESTED, BILL_PAID, CLOSED

    guest_count: Mapped[int] = mapped_column(Integer, default=2)
    waiter_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    bill_requested_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    billing_started_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    closed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    notes: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    closed_reason: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    restaurant: Mapped["Restaurant"] = relationship("Restaurant", backref="table_sessions")
    table: Mapped["Table"] = relationship("Table", backref="table_sessions")
    waiter: Mapped[Optional["User"]] = relationship("User", foreign_keys="[TableSession.waiter_id]")
    orders: Mapped[List["Order"]] = relationship("Order", back_populates="session")
