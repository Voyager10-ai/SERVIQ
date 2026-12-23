import uuid
from datetime import datetime, timezone
from typing import Optional, List
from sqlalchemy import String, Float, Integer, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

class Dish(Base):
    __tablename__ = "dishes"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    restaurant_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("restaurants.id", ondelete="CASCADE"), index=True
    )
    category_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("categories.id", ondelete="CASCADE"), index=True
    )
    
    name: Mapped[str] = mapped_column(String(150))
    short_description: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    full_description: Mapped[Optional[str]] = mapped_column(String(1000), nullable=True)
    
    price: Mapped[float] = mapped_column(Float)
    discount_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    image: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    
    dish_type: Mapped[str] = mapped_column(String(20), default="Veg")
    spice_level: Mapped[str] = mapped_column(String(20), default="Medium")
    portion_size: Mapped[str] = mapped_column(String(20), default="Single")
    serves: Mapped[str] = mapped_column(String(30), default="1 Person")
    preparation_notes: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    
    availability: Mapped[str] = mapped_column(String(30), default="Available")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    status: Mapped[str] = mapped_column(String(20), default="Published")
    
    chef_special: Mapped[bool] = mapped_column(Boolean, default=False)
    best_seller: Mapped[bool] = mapped_column(Boolean, default=False)
    trending: Mapped[bool] = mapped_column(Boolean, default=False)
    recommended: Mapped[bool] = mapped_column(Boolean, default=False)
    new_arrival: Mapped[bool] = mapped_column(Boolean, default=False)
    
    display_priority: Mapped[int] = mapped_column(Integer, default=0)

    
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    restaurant: Mapped["Restaurant"] = relationship("Restaurant", backref="dishes")
    category: Mapped["Category"] = relationship("Category", back_populates="dishes")
    
    images: Mapped[List["DishImage"]] = relationship("DishImage", back_populates="dish", cascade="all, delete-orphan")
    ingredients: Mapped[List["DishIngredient"]] = relationship("DishIngredient", back_populates="dish", cascade="all, delete-orphan")
    nutrition: Mapped[Optional["Nutrition"]] = relationship("Nutrition", back_populates="dish", uselist=False, cascade="all, delete-orphan")
    pairings: Mapped[List["DishPairing"]] = relationship("DishPairing", foreign_keys="DishPairing.dish_id", back_populates="dish", cascade="all, delete-orphan")
    reviews: Mapped[List["Review"]] = relationship("Review", back_populates="dish", cascade="all, delete-orphan")

