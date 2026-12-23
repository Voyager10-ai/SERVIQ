from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import or_, asc, desc
from app.models.dish import Dish
from app.models.dish_submodels import DishIngredient


class DishRepository:

    @staticmethod
    def get_by_id(db: Session, dish_id: str) -> Optional[Dish]:
        return db.query(Dish).filter(Dish.id == dish_id, Dish.is_active == True).first()

    @staticmethod
    def search_and_filter(
        db: Session,
        restaurant_id: str,
        keyword: Optional[str] = None,
        category_id: Optional[str] = None,
        dish_type: Optional[str] = None,
        price_min: Optional[float] = None,
        price_max: Optional[float] = None,
        spice_level: Optional[str] = None,
        availability: Optional[str] = None,
        chef_special: Optional[bool] = None,
        best_seller: Optional[bool] = None,
        trending: Optional[bool] = None,
        recommended: Optional[bool] = None,
        sort_by: Optional[str] = "priority",
        skip: int = 0,
        limit: int = 20
    ) -> tuple[List[Dish], int]:
        query = db.query(Dish).filter(
            Dish.restaurant_id == restaurant_id,
            Dish.is_active == True,
            Dish.status == "Published"
        )

        if category_id:
            query = query.filter(Dish.category_id == category_id)

        if dish_type:
            query = query.filter(Dish.dish_type == dish_type)

        if spice_level:
            query = query.filter(Dish.spice_level == spice_level)

        if availability:
            query = query.filter(Dish.availability == availability)

        if price_min is not None:
            query = query.filter(Dish.price >= price_min)

        if price_max is not None:
            query = query.filter(Dish.price <= price_max)

        if chef_special is True:
            query = query.filter(Dish.chef_special == True)

        if best_seller is True:
            query = query.filter(Dish.best_seller == True)

        if trending is True:
            query = query.filter(Dish.trending == True)

        if recommended is True:
            query = query.filter(Dish.recommended == True)

        if keyword:
            k = f"%{keyword.lower()}%"
            query = query.filter(
                or_(
                    Dish.name.ilike(k),
                    Dish.short_description.ilike(k),
                    Dish.full_description.ilike(k)
                )
            )

        total_count = query.count()

        # Sorting
        if sort_by == "price_asc":
            query = query.order_by(asc(Dish.price))
        elif sort_by == "price_desc":
            query = query.order_by(desc(Dish.price))
        elif sort_by == "newest":
            query = query.order_by(desc(Dish.created_at))
        elif sort_by == "name":
            query = query.order_by(asc(Dish.name))
        else:
            query = query.order_by(asc(Dish.display_priority), asc(Dish.name))

        # Pagination
        dishes = query.offset(skip).limit(min(limit, 100)).all()
        return dishes, total_count

    @staticmethod
    def get_specials(db: Session, restaurant_id: str) -> List[Dish]:
        return db.query(Dish).filter(
            Dish.restaurant_id == restaurant_id,
            Dish.is_active == True,
            Dish.status == "Published",
            Dish.chef_special == True
        ).all()

    @staticmethod
    def get_bestsellers(db: Session, restaurant_id: str) -> List[Dish]:
        return db.query(Dish).filter(
            Dish.restaurant_id == restaurant_id,
            Dish.is_active == True,
            Dish.status == "Published",
            Dish.best_seller == True
        ).all()
