import uuid
from typing import Optional
from sqlalchemy import String, Integer, Float, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

class DishImage(Base):
    __tablename__ = "dish_images"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    dish_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("dishes.id", ondelete="CASCADE"), index=True
    )
    image_url: Mapped[str] = mapped_column(String(500))
    display_order: Mapped[int] = mapped_column(Integer, default=0)

    dish: Mapped["Dish"] = relationship("Dish", back_populates="images")


class DishIngredient(Base):
    __tablename__ = "dish_ingredients"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    dish_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("dishes.id", ondelete="CASCADE"), index=True
    )
    ingredient_name: Mapped[str] = mapped_column(String(100))
    quantity: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    dish: Mapped["Dish"] = relationship("Dish", back_populates="ingredients")


class Nutrition(Base):
    __tablename__ = "nutrition"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    dish_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("dishes.id", ondelete="CASCADE"), unique=True, index=True
    )
    calories: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    protein: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    carbs: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    fat: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    fiber: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    sugar: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    sodium: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    allergens: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)


    dish: Mapped["Dish"] = relationship("Dish", back_populates="nutrition")


class DishPairing(Base):
    __tablename__ = "dish_pairings"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    dish_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("dishes.id", ondelete="CASCADE"), index=True
    )
    recommended_dish_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("dishes.id", ondelete="CASCADE"), index=True
    )

    dish: Mapped["Dish"] = relationship("Dish", foreign_keys=[dish_id], back_populates="pairings")
    recommended_dish: Mapped["Dish"] = relationship("Dish", foreign_keys=[recommended_dish_id])
