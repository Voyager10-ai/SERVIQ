from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.repositories.category_repository import CategoryRepository

router = APIRouter(prefix="/public/categories", tags=["Public Categories"])


@router.get("")
def list_categories(restaurant_id: str, db: Session = Depends(get_db)):
    categories = CategoryRepository.get_all_published(db, restaurant_id)
    return {
        "status": "success",
        "message": f"Retrieved {len(categories)} categories",
        "categories": [
            {
                "id": c.id,
                "name": c.name,
                "description": c.description,
                "image": c.image,
                "display_order": c.display_order
            }
            for c in categories
        ]
    }


@router.get("/{id}")
def get_category_details(id: str, db: Session = Depends(get_db)):
    category, dishes = CategoryRepository.get_category_with_dishes(db, id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    from app.routers.public_menu import format_dish
    return {
        "status": "success",
        "message": "Category details and dishes retrieved",
        "category": {
            "id": category.id,
            "name": category.name,
            "description": category.description,
            "image": category.image,
            "display_order": category.display_order
        },
        "dishes": [format_dish(d) for d in dishes]
    }
