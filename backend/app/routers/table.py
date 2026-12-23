from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
import qrcode
import base64
from io import BytesIO

from app.database import get_db
from app.models.user import User
from app.schemas.table import TableCreate, TableUpdate, TableStatusUpdate, TableResponse
from app.services.table_service import TableService
from app.services.restaurant_service import RestaurantService
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/tables", tags=["Tables"])

def get_current_restaurant_id(current_user: User, db: Session) -> str:
    service = RestaurantService(db)
    restaurant = service.get_restaurant_by_user(current_user.id)
    if not restaurant:
        raise HTTPException(status_code=403, detail="User does not have an active restaurant")
    return restaurant.id

@router.get("", response_model=List[TableResponse])
def get_tables(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    return TableService.get_tables(db, restaurant_id)

@router.get("/{table_id}", response_model=TableResponse)
def get_table(table_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    return TableService.get_table(db, table_id, restaurant_id)

@router.post("", response_model=TableResponse, status_code=status.HTTP_201_CREATED)
def create_table(table_data: TableCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    return TableService.create_table(db, table_data, restaurant_id)

@router.put("/{table_id}", response_model=TableResponse)
def update_table(table_id: str, table_data: TableUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    return TableService.update_table(db, table_id, table_data, restaurant_id)

@router.patch("/{table_id}/status", response_model=TableResponse)
def update_table_status(table_id: str, status_data: TableStatusUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    return TableService.update_table_status(db, table_id, status_data, restaurant_id)

@router.delete("/{table_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_table(table_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    TableService.delete_table(db, table_id, restaurant_id)
    return None

@router.get("/{table_id}/qr")
def get_table_qr(table_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    table = TableService.get_table(db, table_id, restaurant_id)
    # The frontend expects a URL or token. We return the token for the frontend to render it or for /menu/ token validation
    return JSONResponse(content={"qr_token": table.qr_token})

@router.get("/{table_id}/download/png")
def download_qr_png(table_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    restaurant_id = get_current_restaurant_id(current_user, db)
    table = TableService.get_table(db, table_id, restaurant_id)
    
    # Generate QR Code image
    url = f"https://serviq.app/menu/{table.qr_token}"  # Using a placeholder production URL
    img = qrcode.make(url)
    
    buf = BytesIO()
    img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
    
    return JSONResponse(content={"image": f"data:image/png;base64,{b64}"})
    
# Download PDF will also just return the PNG so frontend can handle placing it on a PDF or Print view
@router.get("/{table_id}/download/pdf")
def download_qr_pdf(table_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Redirecting to frontend's print view is handled by frontend, so we just return the same PNG data for simplicity
    return download_qr_png(table_id, current_user, db)


@router.post("/{table_id}/regenerate-qr")
def regenerate_qr_token(table_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Regenerate QR token for a table. Invalidates the old QR code."""
    import uuid as uuid_module
    restaurant_id = get_current_restaurant_id(current_user, db)
    table = TableService.get_table(db, table_id, restaurant_id)
    
    old_token = table.qr_token
    new_token = str(uuid_module.uuid4()).replace("-", "")[:16]
    
    table.qr_token = new_token
    db.commit()
    db.refresh(table)
    
    return JSONResponse(content={
        "status": "success",
        "message": f"QR regenerated successfully for Table {table.table_number}. The previous QR code is no longer active.",
        "old_token": old_token,
        "new_token": new_token,
        "table_id": table.id,
        "table_number": table.table_number
    })


@router.post("/{table_id}/start-cleaning")
def start_table_cleaning(table_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.models.table import Table
    from app.models.audit_log import AuditLog
    table = db.query(Table).filter(Table.id == table_id).first()
    if not table:
        raise HTTPException(status_code=404, detail="Table not found.")

    table.status = "Cleaning Required"
    db.commit()

    audit = AuditLog(
        user_id=current_user.id,
        action="CLEANING_STARTED",
        entity_type="Table",
        entity_id=table.id,
        old_value="Cleaning Required",
        new_value="Cleaning"
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "message": f"Table {table.table_number} cleaning started by {current_user.full_name or 'Staff'}.",
        "table_id": table.id
    }


@router.post("/{table_id}/complete-cleaning")
def complete_table_cleaning(table_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.models.table import Table
    from app.models.audit_log import AuditLog
    table = db.query(Table).filter(Table.id == table_id).first()
    if not table:
        raise HTTPException(status_code=404, detail="Table not found.")

    old_st = table.status
    table.status = "Available"
    db.commit()

    audit = AuditLog(
        user_id=current_user.id,
        action="CLEANING_COMPLETED",
        entity_type="Table",
        entity_id=table.id,
        old_value=old_st,
        new_value="Available"
    )
    db.add(audit)
    db.commit()

    return {
        "status": "success",
        "message": f"Table {table.table_number} is clean and available for seating.",
        "table_id": table.id
    }
