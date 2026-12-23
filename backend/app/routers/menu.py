from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.menu_service import MenuService

router = APIRouter(prefix="/menu", tags=["Public Menu Loader"])


@router.get("/{qr_token}")
def get_menu_by_qr_token(qr_token: str, db: Session = Depends(get_db)):
    return MenuService.get_validated_menu(db, qr_token)
