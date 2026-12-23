from typing import List, Optional, Tuple
from sqlalchemy.orm import Session
from app.models.category import Category
from app.models.dish import Dish


class CategoryRepository:

    @staticmethod
    def get_by_id(db: Session, category_id: str) -> Optional[Category]:
        return db.query(Category).filter(Category.id == category_id, Category.is_active == True).first()

    @staticmethod
    def get_all_published(db: Session, restaurant_id: str) -> List[Category]:
        return db.query(Category).filter(
            Category.restaurant_id == restaurant_id,
            Category.is_active == True,
            Category.status != "Hidden"
        ).order_by(Category.display_order.asc()).all()

    @staticmethod
    def get_category_with_dishes(db: Session, category_id: str) -> Tuple[Optional[Category], List[Dish]]:
        category = CategoryRepository.get_by_id(db, category_id)
        if not category:
            return None, []
        dishes = db.query(Dish).filter(
            Dish.category_id == category_id,
            Dish.is_active == True,
            Dish.status == "Published"
        ).order_by(Dish.display_priority.asc(), Dish.name.asc()).all()
        return category, dishes
