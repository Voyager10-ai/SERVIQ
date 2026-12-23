from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field

class ComboItemBase(BaseModel):
    dish_id: str
    quantity: int = Field(1, ge=1)

class ComboItemCreate(ComboItemBase):
    pass

class ComboItemResponse(ComboItemBase):
    id: str
    combo_id: str
    dish_name: Optional[str] = None
    dish_price: Optional[float] = None
    dish_image: Optional[str] = None

    class Config:
        from_attributes = True


class ComboBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = Field(None, max_length=500)
    price: float = Field(..., ge=0)
    image: Optional[str] = None
    availability: str = Field("Available", description="Available, Out of Stock")
    display_order: int = 0
    is_active: bool = True

class ComboCreate(ComboBase):
    items: List[ComboItemCreate] = []

class ComboUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=150)
    description: Optional[str] = None
    price: Optional[float] = Field(None, ge=0)
    image: Optional[str] = None
    availability: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None
    items: Optional[List[ComboItemCreate]] = None


class ComboResponse(ComboBase):
    id: str
    restaurant_id: str
    created_at: datetime
    updated_at: datetime
    items: List[ComboItemResponse] = []

    class Config:
        from_attributes = True
