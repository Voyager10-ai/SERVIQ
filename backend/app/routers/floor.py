from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.floor import FloorCreate, FloorUpdate, FloorResponse
from app.services.floor_service import FloorService
from app.services.restaurant_service import RestaurantService
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/floors", tags=["Floors"])

def get_current_restaurant_id(current_user: User, db: Session) -> str:
    service = RestaurantService(db)
    restaurant = service.get_restaurant_by_user(current_user.id)
    if not restaurant:
        raise HTTPException(status_code=403, detail="User does not have an active restaurant")
    return restaurant.id

@router.get("", response_model=List[FloorResponse])
def get_floors(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    floors = FloorService.get_floors(db, restaurant_id)
    return floors

@router.post("", response_model=FloorResponse, status_code=status.HTTP_201_CREATED)
def create_floor(floor_data: FloorCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    return FloorService.create_floor(db, floor_data, restaurant_id)

@router.put("/{floor_id}", response_model=FloorResponse)
def update_floor(floor_id: str, floor_data: FloorUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    return FloorService.update_floor(db, floor_id, floor_data, restaurant_id)

@router.delete("/{floor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_floor(floor_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    FloorService.delete_floor(db, floor_id, restaurant_id)
    return None
