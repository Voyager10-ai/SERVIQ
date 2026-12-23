from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.restaurant import Restaurant
from app.models.category import Category
from app.models.dish import Dish
from app.schemas.category import CategoryCreate, CategoryUpdate, CategoryReorder, CategoryResponse
from app.utils.dependencies import get_current_user
from app.config import get_settings

router = APIRouter(prefix="/categories", tags=["Categories"])
settings = get_settings()

def get_current_restaurant(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Restaurant:
    restaurant = db.query(Restaurant).filter(Restaurant.user_id == current_user.id).first()
    if not restaurant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Restaurant not found")
    return restaurant


@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    category_in: CategoryCreate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    # Check duplicate category name inside same restaurant
    existing = db.query(Category).filter(
        Category.restaurant_id == restaurant.id,
        Category.name.ilike(category_in.name)
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Category '{category_in.name}' already exists"
        )

    category = Category(
        restaurant_id=restaurant.id,
        name=category_in.name,
        description=category_in.description,
        image=category_in.image,
        display_order=category_in.display_order,
        is_active=category_in.is_active,
        status=category_in.status if category_in.status else "Published",
    )
    db.add(category)
    db.commit()
    db.refresh(category)
    category.dish_count = 0
    return category


@router.get("", response_model=List[CategoryResponse])
def get_categories(
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    categories = db.query(Category).filter(
        Category.restaurant_id == restaurant.id
    ).order_by(Category.display_order.asc(), Category.name.asc()).all()

    for cat in categories:
        cat.dish_count = db.query(Dish).filter(Dish.category_id == cat.id).count()

    return categories


@router.put("/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: str,
    category_in: CategoryUpdate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    category = db.query(Category).filter(
        Category.id == category_id,
        Category.restaurant_id == restaurant.id
    ).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    if category_in.name and category_in.name.lower() != category.name.lower():
        existing = db.query(Category).filter(
            Category.restaurant_id == restaurant.id,
            Category.name.ilike(category_in.name),
            Category.id != category_id
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Category '{category_in.name}' already exists"
            )
        category.name = category_in.name

    if category_in.description is not None:
        category.description = category_in.description
    if category_in.image is not None:
        category.image = category_in.image
    if category_in.display_order is not None:
        category.display_order = category_in.display_order
    if category_in.is_active is not None:
        category.is_active = category_in.is_active
    if category_in.status is not None:
        category.status = category_in.status

    db.commit()
    db.refresh(category)
    category.dish_count = db.query(Dish).filter(Dish.category_id == category.id).count()
    return category


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: str,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    category = db.query(Category).filter(
        Category.id == category_id,
        Category.restaurant_id == restaurant.id
    ).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    dish_count = db.query(Dish).filter(Dish.category_id == category_id).count()
    if dish_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete category containing {dish_count} dish(es). Please reassign or move dishes first."
        )

    db.delete(category)
    db.commit()
    return None



@router.patch("/reorder", response_model=List[CategoryResponse])
def reorder_categories(
    reorder_in: CategoryReorder,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    for item in reorder_in.items:
        db.query(Category).filter(
            Category.id == item.id,
            Category.restaurant_id == restaurant.id
        ).update({"display_order": item.display_order})

    db.commit()
    return get_categories(restaurant=restaurant, db=db)
