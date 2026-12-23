from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime

class TableBase(BaseModel):
    floor_id: str
    table_number: str
    capacity: int
    shape: str
    status: str = "Available"
    notes: Optional[str] = None
    position_x: float = 0.0
    position_y: float = 0.0
    rotation: float = 0.0
    width: float = 100.0
    height: float = 100.0

class TableCreate(TableBase):
    pass

class TableUpdate(BaseModel):
    floor_id: Optional[str] = None
    table_number: Optional[str] = None
    capacity: Optional[int] = None
    shape: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    position_x: Optional[float] = None
    position_y: Optional[float] = None
    rotation: Optional[float] = None
    width: Optional[float] = None
    height: Optional[float] = None

class TableStatusUpdate(BaseModel):
    status: str

class TableResponse(TableBase):
    id: str
    restaurant_id: str
    qr_token: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
