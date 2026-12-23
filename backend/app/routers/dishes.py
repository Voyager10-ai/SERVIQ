from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.dish_service import DishService
from app.repositories.dish_repository import DishRepository
from app.routers.public_menu import format_dish

router = APIRouter(prefix="/public/dishes", tags=["Public Dishes"])


@router.get("")
def list_dishes(
    restaurant_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    sort_by: Optional[str] = "priority",
    db: Session = Depends(get_db)
):
    return DishService.search_and_filter_dishes(
        db=db,
        restaurant_id=restaurant_id,
        sort_by=sort_by,
        skip=skip,
        limit=limit
    )


@router.get("/search")
def search_dishes(
    restaurant_id: str,
    keyword: str = Query(..., min_length=1),
    category_id: Optional[str] = None,
    veg: Optional[bool] = None,
    price_max: Optional[float] = None,
    spice: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    dish_type = "Veg" if veg is True else None
    return DishService.search_and_filter_dishes(
        db=db,
        restaurant_id=restaurant_id,
        keyword=keyword,
        category_id=category_id,
        dish_type=dish_type,
        price_max=price_max,
        spice_level=spice,
        skip=skip,
        limit=limit
    )


@router.get("/filter")
def filter_dishes(
    restaurant_id: str,
    category_id: Optional[str] = None,
    dish_type: Optional[str] = None,
    chef_special: Optional[bool] = None,
    trending: Optional[bool] = None,
    best_seller: Optional[bool] = None,
    price_min: Optional[float] = None,
    price_max: Optional[float] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    return DishService.search_and_filter_dishes(
        db=db,
        restaurant_id=restaurant_id,
        category_id=category_id,
        dish_type=dish_type,
        chef_special=chef_special,
        trending=trending,
        best_seller=best_seller,
        price_min=price_min,
        price_max=price_max,
        skip=skip,
        limit=limit
    )


@router.get("/specials")
def get_specials(restaurant_id: str, db: Session = Depends(get_db)):
    dishes = DishRepository.get_specials(db, restaurant_id)
    return {
        "status": "success",
        "message": f"Retrieved {len(dishes)} chef specials",
        "dishes": [format_dish(d) for d in dishes]
    }


@router.get("/best-sellers")
def get_bestsellers(restaurant_id: str, db: Session = Depends(get_db)):
    dishes = DishRepository.get_bestsellers(db, restaurant_id)
    return {
        "status": "success",
        "message": f"Retrieved {len(dishes)} best sellers",
        "dishes": [format_dish(d) for d in dishes]
    }


@router.get("/{id}")
def get_dish_by_id(id: str, db: Session = Depends(get_db)):
    return DishService.get_dish_details(db, id)
