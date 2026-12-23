from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field

class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=255)
    image: Optional[str] = None
    display_order: int = 0
    is_active: bool = True
    status: str = "Published"

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    image: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None
    status: Optional[str] = None


class CategoryReorderItem(BaseModel):
    id: str
    display_order: int

class CategoryReorder(BaseModel):
    items: List[CategoryReorderItem]

class CategoryResponse(CategoryBase):
    id: str
    restaurant_id: str
    created_at: datetime
    updated_at: datetime
    dish_count: Optional[int] = 0

    class Config:
        from_attributes = True
