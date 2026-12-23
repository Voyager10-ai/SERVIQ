import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import String, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class QRAnalytics(Base):
    __tablename__ = "qr_analytics"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    restaurant_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), index=True
    )
    table_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tables.id", ondelete="CASCADE"), index=True
    )
    qr_token: Mapped[str] = mapped_column(String(100), index=True)
    event_type: Mapped[str] = mapped_column(
        String(50), default="QR_SCANNED"
    )  # QR_SCANNED, MENU_VIEWED, AI_USED, WAITER_CALLED
    device_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    restaurant: Mapped["Restaurant"] = relationship("Restaurant", backref="qr_analytics")
    table: Mapped["Table"] = relationship("Table", backref="qr_analytics")
