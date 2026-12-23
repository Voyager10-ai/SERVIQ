import json
from typing import Optional

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.restaurant import RestaurantCreate, RestaurantResponse
from app.services.restaurant_service import RestaurantService
from app.utils.dependencies import get_current_user
from app.utils.storage import get_storage

router = APIRouter(prefix="/restaurant", tags=["Restaurant"])


@router.post("/onboard", response_model=RestaurantResponse, status_code=201)
async def onboard_restaurant(
    restaurant_name: str = Form(...),
    restaurant_type: str = Form(...),
    owner_name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    country: str = Form(...),
    state: str = Form(...),
    city: str = Form(...),
    address: str = Form(...),
    opening_time: str = Form(...),
    closing_time: str = Form(...),
    timezone: str = Form(...),
    currency: str = Form(...),
    gst_number: Optional[str] = Form(None),
    logo: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data = RestaurantCreate(
        restaurant_name=restaurant_name,
        restaurant_type=restaurant_type,
        owner_name=owner_name,
        email=email,
        phone=phone,
        country=country,
        state=state,
        city=city,
        address=address,
        gst_number=gst_number,
        opening_time=opening_time,
        closing_time=closing_time,
        timezone=timezone,
        currency=currency,
    )

    logo_url = None
    if logo and logo.filename:
        allowed_types = {"image/jpeg", "image/png", "image/webp", "image/svg+xml"}
        if logo.content_type not in allowed_types:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File type {logo.content_type} not allowed. Use JPEG, PNG, WebP, or SVG.",
            )
        storage = get_storage()
        logo_url = await storage.upload(logo, folder="logos")

    service = RestaurantService(db)
    restaurant = service.create_restaurant(data, current_user, logo_url)
    return RestaurantResponse.model_validate(restaurant)


@router.get("/me", response_model=RestaurantResponse)
def get_my_restaurant(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    service = RestaurantService(db)
    restaurant = service.get_restaurant_by_user(current_user.id)
    if not restaurant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No restaurant found. Please complete onboarding.",
        )
    return RestaurantResponse.model_validate(restaurant)
