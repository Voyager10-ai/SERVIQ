from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.restaurant import Restaurant
from app.models.dish import Dish
from app.models.combo import Combo, ComboItem
from app.schemas.combo import ComboCreate, ComboUpdate, ComboResponse
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/combos", tags=["Combos"])

def get_current_restaurant(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Restaurant:
    restaurant = db.query(Restaurant).filter(Restaurant.user_id == current_user.id).first()
    if not restaurant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Restaurant not found")
    return restaurant


def format_combo_response(combo: Combo) -> dict:
    items_response = []
    for item in combo.items:
        items_response.append({
            "id": item.id,
            "combo_id": item.combo_id,
            "dish_id": item.dish_id,
            "quantity": item.quantity,
            "dish_name": item.dish.name if item.dish else None,
            "dish_price": item.dish.price if item.dish else None,
            "dish_image": item.dish.image if item.dish else None,
        })
    return {
        "id": combo.id,
        "restaurant_id": combo.restaurant_id,
        "name": combo.name,
        "description": combo.description,
        "price": combo.price,
        "image": combo.image,
        "availability": getattr(combo, "availability", "Available"),
        "display_order": getattr(combo, "display_order", 0),
        "is_active": combo.is_active,
        "created_at": combo.created_at,
        "updated_at": combo.updated_at,
        "items": items_response
    }


@router.post("", response_model=ComboResponse, status_code=status.HTTP_201_CREATED)
def create_combo(
    combo_in: ComboCreate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    combo = Combo(
        restaurant_id=restaurant.id,
        name=combo_in.name,
        description=combo_in.description,
        price=combo_in.price,
        image=combo_in.image,
        availability=combo_in.availability if combo_in.availability else "Available",
        display_order=combo_in.display_order,
        is_active=combo_in.is_active
    )

    db.add(combo)
    db.commit()
    db.refresh(combo)

    if combo_in.items:
        for item in combo_in.items:
            db.add(ComboItem(
                combo_id=combo.id,
                dish_id=item.dish_id,
                quantity=item.quantity
            ))
        db.commit()
        db.refresh(combo)

    return format_combo_response(combo)


@router.get("", response_model=List[ComboResponse])
def get_combos(
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    combos = db.query(Combo).filter(Combo.restaurant_id == restaurant.id).order_by(Combo.created_at.desc()).all()
    return [format_combo_response(c) for c in combos]


@router.put("/{combo_id}", response_model=ComboResponse)
def update_combo(
    combo_id: str,
    combo_in: ComboUpdate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    combo = db.query(Combo).filter(
        Combo.id == combo_id,
        Combo.restaurant_id == restaurant.id
    ).first()
    if not combo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Combo not found")

    update_data = combo_in.model_dump(exclude_unset=True)
    items_in = update_data.pop("items", None)

    for field, val in update_data.items():
        setattr(combo, field, val)

    if items_in is not None:
        db.query(ComboItem).filter(ComboItem.combo_id == combo.id).delete()
        for item in items_in:
            db.add(ComboItem(
                combo_id=combo.id,
                dish_id=item["dish_id"],
                quantity=item["quantity"]
            ))

    db.commit()
    db.refresh(combo)
    return format_combo_response(combo)


@router.delete("/{combo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_combo(
    combo_id: str,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    combo = db.query(Combo).filter(
        Combo.id == combo_id,
        Combo.restaurant_id == restaurant.id
    ).first()
    if not combo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Combo not found")

    db.delete(combo)
    db.commit()
    return None
