import uuid
import string
import random
from typing import List
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.table import Table
from app.models.floor import Floor
from app.schemas.table import TableCreate, TableUpdate, TableStatusUpdate

def generate_qr_token() -> str:
    # 12 char random alphanumeric string
    chars = string.ascii_letters + string.digits
    return ''.join(random.choice(chars) for _ in range(12))

class TableService:
    @staticmethod
    def get_tables(db: Session, restaurant_id: str) -> List[Table]:
        return db.query(Table).filter(Table.restaurant_id == restaurant_id).all()

    @staticmethod
    def get_table(db: Session, table_id: str, restaurant_id: str) -> Table:
        table = db.query(Table).filter(Table.id == table_id, Table.restaurant_id == restaurant_id).first()
        if not table:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Table not found")
        return table

    @staticmethod
    def create_table(db: Session, table_data: TableCreate, restaurant_id: str) -> Table:
        if table_data.capacity <= 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Capacity must be greater than zero")
            
        # Verify floor belongs to this restaurant
        floor = db.query(Floor).filter(Floor.id == table_data.floor_id, Floor.restaurant_id == restaurant_id).first()
        if not floor:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Floor not found")
            
        # Check table number uniqueness on this floor
        existing_table = db.query(Table).filter(
            Table.floor_id == table_data.floor_id, 
            Table.table_number == table_data.table_number
        ).first()
        if existing_table:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Table number already exists on this floor")

        qr_token = generate_qr_token()
        # Ensure qr_token is unique
        while db.query(Table).filter(Table.qr_token == qr_token).first():
            qr_token = generate_qr_token()

        new_table = Table(
            restaurant_id=restaurant_id,
            qr_token=qr_token,
            **table_data.model_dump()
        )
        db.add(new_table)
        db.commit()
        db.refresh(new_table)
        return new_table

    @staticmethod
    def update_table(db: Session, table_id: str, table_data: TableUpdate, restaurant_id: str) -> Table:
        table = TableService.get_table(db, table_id, restaurant_id)
        
        if table_data.capacity is not None and table_data.capacity <= 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Capacity must be greater than zero")

        if table_data.floor_id is not None or table_data.table_number is not None:
            new_floor_id = table_data.floor_id if table_data.floor_id is not None else table.floor_id
            new_table_num = table_data.table_number if table_data.table_number is not None else table.table_number
            
            # verify floor belongs to restaurant if changed
            if table_data.floor_id is not None:
                floor = db.query(Floor).filter(Floor.id == new_floor_id, Floor.restaurant_id == restaurant_id).first()
                if not floor:
                    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Floor not found")
            
            # verify uniqueness if floor or number changed
            if new_floor_id != table.floor_id or new_table_num != table.table_number:
                existing_table = db.query(Table).filter(
                    Table.floor_id == new_floor_id, 
                    Table.table_number == new_table_num
                ).first()
                if existing_table:
                    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Table number already exists on this floor")
        
        update_data = table_data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(table, key, value)
            
        db.commit()
        db.refresh(table)
        return table

    @staticmethod
    def update_table_status(db: Session, table_id: str, status_data: TableStatusUpdate, restaurant_id: str) -> Table:
        table = TableService.get_table(db, table_id, restaurant_id)
        valid_statuses = ["Available", "Occupied", "Cleaning Required", "Reserved", "Disabled"]
        if status_data.status not in valid_statuses:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status")
            
        table.status = status_data.status
        db.commit()
        db.refresh(table)
        return table

    @staticmethod
    def delete_table(db: Session, table_id: str, restaurant_id: str) -> None:
        table = TableService.get_table(db, table_id, restaurant_id)
        db.delete(table)
        db.commit()
