import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import String, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class TaxSetting(Base):
    __tablename__ = "tax_settings"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    restaurant_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), index=True
    )

    name: Mapped[str] = mapped_column(String(50))  # e.g., CGST, SGST, VAT, Service Tax
    rate: Mapped[float] = mapped_column(Float, default=2.5)  # e.g., 2.5 for 2.5%
    tax_type: Mapped[str] = mapped_column(String(20), default="PERCENTAGE")  # PERCENTAGE, FIXED
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    restaurant: Mapped["Restaurant"] = relationship("Restaurant", backref="tax_settings")
