from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.restaurant import Restaurant
from app.models.user import User
from app.schemas.restaurant import RestaurantCreate


class RestaurantService:
    def __init__(self, db: Session):
        self.db = db

    def create_restaurant(self, data: RestaurantCreate, user: User, logo_url: Optional[str] = None) -> Restaurant:
        existing = self.db.query(Restaurant).filter(Restaurant.user_id == user.id).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Restaurant already registered for this account",
            )

        restaurant = Restaurant(
            user_id=user.id,
            restaurant_name=data.restaurant_name,
            restaurant_type=data.restaurant_type,
            owner_name=data.owner_name,
            email=data.email,
            phone=data.phone,
            country=data.country,
            state=data.state,
            city=data.city,
            address=data.address,
            gst_number=data.gst_number,
            logo_url=logo_url,
            opening_time=data.opening_time,
            closing_time=data.closing_time,
            timezone=data.timezone,
            currency=data.currency,
        )

        self.db.add(restaurant)
        user.has_onboarded = True
        self.db.commit()
        self.db.refresh(restaurant)
        return restaurant

    def get_restaurant_by_user(self, user_id: str) -> Optional[Restaurant]:
        return self.db.query(Restaurant).filter(Restaurant.user_id == user_id).first()
