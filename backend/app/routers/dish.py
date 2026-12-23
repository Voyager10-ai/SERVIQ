from typing import List, Optional
import os, uuid, shutil
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models.user import User
from app.models.restaurant import Restaurant
from app.models.category import Category
from app.models.dish import Dish
from app.models.dish_submodels import DishImage, DishIngredient, Nutrition, DishPairing
from app.schemas.dish import (
    DishCreate, DishUpdate, DishAvailabilityUpdate, DishStatusUpdate, BulkActionRequest, DishResponse, DishImageResponse
)
from app.utils.dependencies import get_current_user
from app.config import get_settings


router = APIRouter(prefix="/dishes", tags=["Dishes"])
settings = get_settings()

def get_current_restaurant(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Restaurant:
    restaurant = db.query(Restaurant).filter(Restaurant.user_id == current_user.id).first()
    if not restaurant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Restaurant not found")
    return restaurant


def format_dish_response(dish: Dish) -> dict:
    return {
        "id": dish.id,
        "restaurant_id": dish.restaurant_id,
        "category_id": dish.category_id,
        "name": dish.name,
        "short_description": dish.short_description,
        "full_description": dish.full_description,
        "price": dish.price,
        "discount_price": dish.discount_price,
        "image": dish.image,
        "dish_type": dish.dish_type,
        "spice_level": dish.spice_level,
        "portion_size": dish.portion_size,
        "serves": dish.serves,
        "preparation_notes": dish.preparation_notes,
        "availability": dish.availability,
        "is_active": dish.is_active,
        "status": getattr(dish, "status", "Published"),
        "chef_special": dish.chef_special,
        "best_seller": dish.best_seller,
        "trending": dish.trending,
        "recommended": getattr(dish, "recommended", False),
        "new_arrival": getattr(dish, "new_arrival", False),
        "display_priority": dish.display_priority,
        "created_at": dish.created_at,
        "updated_at": dish.updated_at,
        "images": dish.images,
        "ingredients": dish.ingredients,
        "nutrition": dish.nutrition,
        "pairing_dish_ids": [p.recommended_dish_id for p in dish.pairings] if dish.pairings else []
    }


@router.post("/upload-image", status_code=status.HTTP_201_CREATED)
def upload_dish_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File must be an image")

    ext = os.path.splitext(file.filename)[1].lower() or ".jpg"
    allowed_exts = [".jpg", ".jpeg", ".png", ".webp"]
    if ext not in allowed_exts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image format '{ext}'. Allowed formats: JPG, JPEG, PNG, WEBP"
        )

    # Read and validate file size (Max 5MB)
    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)
    if file_size > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image file size exceeds maximum limit of 5 MB"
        )

    dishes_dir = os.path.join(settings.UPLOAD_DIR, "dishes")
    os.makedirs(dishes_dir, exist_ok=True)

    filename = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join(dishes_dir, filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    image_url = f"/uploads/dishes/{filename}"
    return {"image_url": image_url}


@router.post("", response_model=DishResponse, status_code=status.HTTP_201_CREATED)
def create_dish(
    dish_in: DishCreate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    category = db.query(Category).filter(
        Category.id == dish_in.category_id,
        Category.restaurant_id == restaurant.id
    ).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category not found")

    existing = db.query(Dish).filter(
        Dish.category_id == dish_in.category_id,
        Dish.name.ilike(dish_in.name)
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Dish '{dish_in.name}' already exists in this category"
        )

    dish = Dish(
        restaurant_id=restaurant.id,
        category_id=dish_in.category_id,
        name=dish_in.name,
        short_description=dish_in.short_description,
        full_description=dish_in.full_description,
        price=dish_in.price,
        discount_price=dish_in.discount_price,
        image=dish_in.image,
        dish_type=dish_in.dish_type,
        spice_level=dish_in.spice_level,
        portion_size=dish_in.portion_size,
        serves=dish_in.serves,
        preparation_notes=dish_in.preparation_notes,
        availability=dish_in.availability,
        is_active=dish_in.is_active,
        status=dish_in.status if dish_in.status else "Published",
        chef_special=dish_in.chef_special,
        best_seller=dish_in.best_seller,
        trending=dish_in.trending,
        recommended=dish_in.recommended,
        new_arrival=dish_in.new_arrival,
        display_priority=dish_in.display_priority,
    )
    db.add(dish)
    db.commit()
    db.refresh(dish)

    if dish_in.ingredients:
        for ing in dish_in.ingredients:
            db.add(DishIngredient(
                dish_id=dish.id,
                ingredient_name=ing.ingredient_name,
                quantity=ing.quantity
            ))

    if dish_in.nutrition:
        db.add(Nutrition(
            dish_id=dish.id,
            calories=dish_in.nutrition.calories,
            protein=dish_in.nutrition.protein,
            carbs=dish_in.nutrition.carbs,
            fat=dish_in.nutrition.fat,
            fiber=dish_in.nutrition.fiber,
            sugar=dish_in.nutrition.sugar,
            sodium=dish_in.nutrition.sodium,
            allergens=dish_in.nutrition.allergens
        ))

    if dish_in.pairing_dish_ids:
        for pair_id in dish_in.pairing_dish_ids:
            db.add(DishPairing(dish_id=dish.id, recommended_dish_id=pair_id))

    db.commit()
    db.refresh(dish)
    return format_dish_response(dish)



@router.post("/bulk-action")
def bulk_action_dishes(
    req: BulkActionRequest,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    dishes = db.query(Dish).filter(
        Dish.id.in_(req.dish_ids),
        Dish.restaurant_id == restaurant.id
    ).all()
    if not dishes:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No matching dishes found")

    action = req.action.lower()
    if action == "hide":
        for d in dishes:
            d.status = "Hidden"
    elif action == "publish":
        for d in dishes:
            d.status = "Published"
    elif action == "delete":
        for d in dishes:
            db.delete(d)
    elif action == "move_category":
        if not req.target_category_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="target_category_id required for move_category")
        cat = db.query(Category).filter(Category.id == req.target_category_id, Category.restaurant_id == restaurant.id).first()
        if not cat:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target category not found")
        for d in dishes:
            d.category_id = req.target_category_id
    elif action == "change_availability":
        if not req.target_availability:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="target_availability required")
        for d in dishes:
            d.availability = req.target_availability
    elif action == "change_status":
        if not req.target_status:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="target_status required")
        for d in dishes:
            d.status = req.target_status
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unsupported action '{req.action}'")

    db.commit()
    return {"message": f"Bulk action '{action}' performed on {len(dishes)} dish(es)"}


@router.get("", response_model=List[DishResponse])
def get_dishes(
    category_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    dish_type: Optional[str] = Query(None),
    availability: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    chef_special: Optional[bool] = Query(None),
    best_seller: Optional[bool] = Query(None),
    trending: Optional[bool] = Query(None),
    recommended: Optional[bool] = Query(None),
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    query = db.query(Dish).filter(Dish.restaurant_id == restaurant.id)

    if category_id:
        query = query.filter(Dish.category_id == category_id)
    if dish_type:
        query = query.filter(Dish.dish_type == dish_type)
    if availability:
        query = query.filter(Dish.availability == availability)
    if status:
        query = query.filter(Dish.status == status)
    if chef_special is not None:
        query = query.filter(Dish.chef_special == chef_special)
    if best_seller is not None:
        query = query.filter(Dish.best_seller == best_seller)
    if trending is not None:
        query = query.filter(Dish.trending == trending)
    if recommended is not None:
        query = query.filter(Dish.recommended == recommended)
    if search:
        query = query.filter(
            or_(
                Dish.name.ilike(f"%{search}%"),
                Dish.short_description.ilike(f"%{search}%"),
                Dish.full_description.ilike(f"%{search}%")
            )
        )

    dishes = query.order_by(Dish.display_priority.asc(), Dish.name.asc()).all()
    return [format_dish_response(d) for d in dishes]


@router.get("/{dish_id}", response_model=DishResponse)
def get_dish(
    dish_id: str,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    dish = db.query(Dish).filter(
        Dish.id == dish_id,
        Dish.restaurant_id == restaurant.id
    ).first()
    if not dish:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dish not found")
    return format_dish_response(dish)


@router.put("/{dish_id}", response_model=DishResponse)
def update_dish(
    dish_id: str,
    dish_in: DishUpdate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    dish = db.query(Dish).filter(
        Dish.id == dish_id,
        Dish.restaurant_id == restaurant.id
    ).first()
    if not dish:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dish not found")

    target_category_id = dish_in.category_id or dish.category_id
    if dish_in.name and dish_in.name.lower() != dish.name.lower():
        existing = db.query(Dish).filter(
            Dish.category_id == target_category_id,
            Dish.name.ilike(dish_in.name),
            Dish.id != dish_id
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Dish '{dish_in.name}' already exists in this category"
            )

    update_data = dish_in.model_dump(exclude_unset=True)
    ingredients_in = update_data.pop("ingredients", None)
    nutrition_in = update_data.pop("nutrition", None)
    pairings_in = update_data.pop("pairing_dish_ids", None)

    for field, val in update_data.items():
        setattr(dish, field, val)

    if ingredients_in is not None:
        db.query(DishIngredient).filter(DishIngredient.dish_id == dish.id).delete()
        for ing in ingredients_in:
            db.add(DishIngredient(
                dish_id=dish.id,
                ingredient_name=ing["ingredient_name"],
                quantity=ing.get("quantity")
            ))

    if nutrition_in is not None:
        db.query(Nutrition).filter(Nutrition.dish_id == dish.id).delete()
        db.add(Nutrition(
            dish_id=dish.id,
            calories=nutrition_in.get("calories"),
            protein=nutrition_in.get("protein"),
            carbs=nutrition_in.get("carbs"),
            fat=nutrition_in.get("fat"),
            fiber=nutrition_in.get("fiber"),
            sugar=nutrition_in.get("sugar"),
            sodium=nutrition_in.get("sodium"),
            allergens=nutrition_in.get("allergens")
        ))

    if pairings_in is not None:
        db.query(DishPairing).filter(DishPairing.dish_id == dish.id).delete()
        for pair_id in pairings_in:
            db.add(DishPairing(dish_id=dish.id, recommended_dish_id=pair_id))

    db.commit()
    db.refresh(dish)
    return format_dish_response(dish)


@router.delete("/{dish_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_dish(
    dish_id: str,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    dish = db.query(Dish).filter(
        Dish.id == dish_id,
        Dish.restaurant_id == restaurant.id
    ).first()
    if not dish:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dish not found")

    db.delete(dish)
    db.commit()
    return None


@router.post("/{dish_id}/duplicate", response_model=DishResponse, status_code=status.HTTP_201_CREATED)
def duplicate_dish(
    dish_id: str,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    original = db.query(Dish).filter(
        Dish.id == dish_id,
        Dish.restaurant_id == restaurant.id
    ).first()
    if not original:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Original dish not found")

    copy_name = f"{original.name} (Copy)"
    count = 1
    while db.query(Dish).filter(Dish.category_id == original.category_id, Dish.name.ilike(copy_name)).first():
        count += 1
        copy_name = f"{original.name} (Copy {count})"

    new_dish = Dish(
        restaurant_id=restaurant.id,
        category_id=original.category_id,
        name=copy_name,
        short_description=original.short_description,
        full_description=original.full_description,
        price=original.price,
        discount_price=original.discount_price,
        image=original.image,
        dish_type=original.dish_type,
        spice_level=original.spice_level,
        portion_size=original.portion_size,
        serves=original.serves,
        preparation_notes=original.preparation_notes,
        availability=original.availability,
        is_active=original.is_active,
        status=getattr(original, "status", "Published"),
        chef_special=original.chef_special,
        best_seller=original.best_seller,
        trending=original.trending,
        recommended=getattr(original, "recommended", False),
        new_arrival=getattr(original, "new_arrival", False),
        display_priority=original.display_priority,
    )
    db.add(new_dish)
    db.commit()
    db.refresh(new_dish)

    for ing in original.ingredients:
        db.add(DishIngredient(
            dish_id=new_dish.id,
            ingredient_name=ing.ingredient_name,
            quantity=ing.quantity
        ))

    if original.nutrition:
        db.add(Nutrition(
            dish_id=new_dish.id,
            calories=original.nutrition.calories,
            protein=original.nutrition.protein,
            carbs=original.nutrition.carbs,
            fat=original.nutrition.fat,
            fiber=getattr(original.nutrition, "fiber", None),
            sugar=getattr(original.nutrition, "sugar", None),
            sodium=getattr(original.nutrition, "sodium", None),
            allergens=original.nutrition.allergens
        ))

    db.commit()
    db.refresh(new_dish)
    return format_dish_response(new_dish)


@router.patch("/{dish_id}/availability", response_model=DishResponse)
def update_dish_availability(
    dish_id: str,
    avail_in: DishAvailabilityUpdate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    dish = db.query(Dish).filter(
        Dish.id == dish_id,
        Dish.restaurant_id == restaurant.id
    ).first()
    if not dish:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dish not found")

    dish.availability = avail_in.availability
    db.commit()
    db.refresh(dish)
    return format_dish_response(dish)


@router.patch("/{dish_id}/status", response_model=DishResponse)
def update_dish_status(
    dish_id: str,
    status_in: DishStatusUpdate,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    dish = db.query(Dish).filter(
        Dish.id == dish_id,
        Dish.restaurant_id == restaurant.id
    ).first()
    if not dish:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dish not found")

    dish.status = status_in.status
    db.commit()
    db.refresh(dish)
    return format_dish_response(dish)



@router.post("/{dish_id}/images", response_model=DishImageResponse, status_code=status.HTTP_201_CREATED)
def add_dish_image(
    dish_id: str,
    file: UploadFile = File(...),
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    dish = db.query(Dish).filter(
        Dish.id == dish_id,
        Dish.restaurant_id == restaurant.id
    ).first()
    if not dish:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dish not found")

    dishes_dir = os.path.join(settings.UPLOAD_DIR, "dishes")
    os.makedirs(dishes_dir, exist_ok=True)

    ext = os.path.splitext(file.filename)[1] or ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join(dishes_dir, filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    image_url = f"/uploads/dishes/{filename}"
    dish_img = DishImage(
        dish_id=dish.id,
        image_url=image_url,
        display_order=len(dish.images)
    )
    db.add(dish_img)
    db.commit()
    db.refresh(dish_img)
    return dish_img


@router.delete("/images/{image_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_dish_image(
    image_id: str,
    restaurant: Restaurant = Depends(get_current_restaurant),
    db: Session = Depends(get_db)
):
    dish_img = db.query(DishImage).filter(DishImage.id == image_id).first()
    if not dish_img:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found")

    db.delete(dish_img)
    db.commit()
    return None
