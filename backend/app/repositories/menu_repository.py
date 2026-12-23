from typing import Optional, Tuple, List
from sqlalchemy.orm import Session
from app.models.table import Table
from app.models.restaurant import Restaurant
from app.models.floor import Floor
from app.models.category import Category
from app.models.dish import Dish
from app.models.combo import Combo


class MenuRepository:

    @staticmethod
    def get_table_and_restaurant_by_token(db: Session, token: str) -> Optional[Tuple[Table, Restaurant, Optional[Floor]]]:
        table = db.query(Table).filter(Table.qr_token == token).first()
        if not table or table.status == "Disabled":
            return None

        restaurant = db.query(Restaurant).filter(Restaurant.id == table.restaurant_id).first()
        if not restaurant or (restaurant.owner and not restaurant.owner.is_active):
            return None

        floor = db.query(Floor).filter(Floor.id == table.floor_id).first()
        return table, restaurant, floor

    @staticmethod
    def get_published_categories(db: Session, restaurant_id: str) -> List[Category]:
        return db.query(Category).filter(
            Category.restaurant_id == restaurant_id,
            Category.is_active == True,
            Category.status != "Hidden"
        ).order_by(Category.display_order.asc(), Category.name.asc()).all()

    @staticmethod
    def get_published_dishes(db: Session, restaurant_id: str) -> List[Dish]:
        return db.query(Dish).filter(
            Dish.restaurant_id == restaurant_id,
            Dish.is_active == True,
            Dish.status == "Published"
        ).order_by(Dish.display_priority.asc(), Dish.name.asc()).all()

    @staticmethod
    def get_published_combos(db: Session, restaurant_id: str) -> List[Combo]:
        return db.query(Combo).filter(
            Combo.restaurant_id == restaurant_id,
            Combo.is_active == True
        ).order_by(Combo.created_at.desc()).all()
