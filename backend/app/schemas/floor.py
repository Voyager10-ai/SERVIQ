from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime

class FloorBase(BaseModel):
    name: str
    description: Optional[str] = None
    display_order: int = 0

class FloorCreate(FloorBase):
    pass

class FloorUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    display_order: Optional[int] = None

class FloorResponse(FloorBase):
    id: str
    restaurant_id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
