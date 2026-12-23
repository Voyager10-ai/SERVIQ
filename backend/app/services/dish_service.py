from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.repositories.dish_repository import DishRepository
from app.repositories.review_repository import ReviewRepository
from app.routers.public_menu import format_dish


class DishService:

    @staticmethod
    def get_dish_details(db: Session, dish_id: str) -> Dict[str, Any]:
        dish = DishRepository.get_by_id(db, dish_id)
        if not dish:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Dish not found or currently unavailable."
            )

        avg_rating, review_count = ReviewRepository.get_dish_rating_summary(db, dish_id)
        reviews = ReviewRepository.get_by_dish_id(db, dish_id, skip=0, limit=5)

        formatted = format_dish(dish)
        formatted["avg_rating"] = avg_rating
        formatted["review_count"] = review_count
        formatted["reviews"] = [
            {
                "id": r.id,
                "customer_name": r.customer_name,
                "rating": r.rating,
                "review": r.review,
                "owner_reply": r.owner_reply,
                "created_at": r.created_at.isoformat() if r.created_at else None
            }
            for r in reviews
        ]

        return {
            "status": "success",
            "message": "Dish details retrieved",
            "dish": formatted
        }

    @staticmethod
    def search_and_filter_dishes(
        db: Session,
        restaurant_id: str,
        keyword: Optional[str] = None,
        category_id: Optional[str] = None,
        dish_type: Optional[str] = None,
        price_min: Optional[float] = None,
        price_max: Optional[float] = None,
        spice_level: Optional[str] = None,
        chef_special: Optional[bool] = None,
        best_seller: Optional[bool] = None,
        trending: Optional[bool] = None,
        sort_by: Optional[str] = "priority",
        skip: int = 0,
        limit: int = 20
    ) -> Dict[str, Any]:
        dishes, total_count = DishRepository.search_and_filter(
            db=db,
            restaurant_id=restaurant_id,
            keyword=keyword,
            category_id=category_id,
            dish_type=dish_type,
            price_min=price_min,
            price_max=price_max,
            spice_level=spice_level,
            chef_special=chef_special,
            best_seller=best_seller,
            trending=trending,
            sort_by=sort_by,
            skip=skip,
            limit=limit
        )

        return {
            "status": "success",
            "message": f"Found {total_count} matching dishes",
            "total_count": total_count,
            "skip": skip,
            "limit": limit,
            "dishes": [format_dish(d) for d in dishes]
        }
