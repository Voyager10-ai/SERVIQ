from typing import List
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.floor import Floor
from app.models.table import Table
from app.schemas.floor import FloorCreate, FloorUpdate

class FloorService:
    @staticmethod
    def get_floors(db: Session, restaurant_id: str) -> List[Floor]:
        return db.query(Floor).filter(Floor.restaurant_id == restaurant_id).order_by(Floor.display_order.asc()).all()

    @staticmethod
    def get_floor(db: Session, floor_id: str, restaurant_id: str) -> Floor:
        floor = db.query(Floor).filter(Floor.id == floor_id, Floor.restaurant_id == restaurant_id).first()
        if not floor:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Floor not found")
        return floor

    @staticmethod
    def create_floor(db: Session, floor_data: FloorCreate, restaurant_id: str) -> Floor:
        new_floor = Floor(
            restaurant_id=restaurant_id,
            name=floor_data.name,
            description=floor_data.description,
            display_order=floor_data.display_order
        )
        db.add(new_floor)
        db.commit()
        db.refresh(new_floor)
        return new_floor

    @staticmethod
    def update_floor(db: Session, floor_id: str, floor_data: FloorUpdate, restaurant_id: str) -> Floor:
        floor = FloorService.get_floor(db, floor_id, restaurant_id)
        
        update_data = floor_data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(floor, key, value)
            
        db.commit()
        db.refresh(floor)
        return floor

    @staticmethod
    def delete_floor(db: Session, floor_id: str, restaurant_id: str) -> None:
        floor = FloorService.get_floor(db, floor_id, restaurant_id)
        
        # Check if tables exist
        tables_count = db.query(Table).filter(Table.floor_id == floor_id).count()
        if tables_count > 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Cannot delete floor because it contains tables. Move or delete the tables first."
            )
            
        db.delete(floor)
        db.commit()
