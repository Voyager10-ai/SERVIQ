import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import String, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    restaurant_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), index=True
    )
    user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    role_target: Mapped[str] = mapped_column(
        String(30), default="all"
    )  # waiter, kitchen, manager, all

    type: Mapped[str] = mapped_column(
        String(50)
    )  # ORDER_READY, ORDER_DELAYED, KITCHEN_ATTENTION, SERVICE_ATTENTION, BILL_REQUESTED, ITEM_UNAVAILABLE, ORDER_UPDATED, ORDER_CANCELLED

    title: Mapped[str] = mapped_column(String(200))
    message: Mapped[str] = mapped_column(Text)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, index=True)

    order_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("orders.id", ondelete="CASCADE"), nullable=True, index=True
    )
    table_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("tables.id", ondelete="CASCADE"), nullable=True, index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )

    restaurant: Mapped["Restaurant"] = relationship("Restaurant", backref="notifications")
    user: Mapped[Optional["User"]] = relationship("User")
    order: Mapped[Optional["Order"]] = relationship("Order")
    table: Mapped[Optional["Table"]] = relationship("Table")
