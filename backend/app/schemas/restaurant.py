from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime


class RestaurantCreate(BaseModel):
    restaurant_name: str = Field(..., min_length=2, max_length=200)
    restaurant_type: str = Field(..., pattern="^(restaurant|cafe)$")
    owner_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=20)
    country: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    city: str = Field(..., min_length=2, max_length=100)
    address: str = Field(..., min_length=5, max_length=500)
    gst_number: Optional[str] = Field(None, max_length=50)
    opening_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    closing_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    timezone: str = Field(..., min_length=2, max_length=50)
    currency: str = Field(..., min_length=1, max_length=10)


class RestaurantResponse(BaseModel):
    id: str
    user_id: str
    restaurant_name: str
    restaurant_type: str
    owner_name: str
    email: str
    phone: str
    country: str
    state: str
    city: str
    address: str
    gst_number: Optional[str]
    logo_url: Optional[str]
    opening_time: str
    closing_time: str
    timezone: str
    currency: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
