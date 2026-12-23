from typing import Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.ai_service import AIService

router = APIRouter(prefix="/ai", tags=["AI Food Assistant APIs"])


class RecommendRequest(BaseModel):
    qr_token: str
    guest_count: Optional[int] = 2
    budget: Optional[float] = None
    preferences: Optional[str] = None
    diet: Optional[str] = None


class ExplainRequest(BaseModel):
    qr_token: str
    dish_id: str
    question: Optional[str] = "Explain this dish"


class CompareRequest(BaseModel):
    qr_token: str
    dish_a_id: str
    dish_b_id: str


@router.post("/recommend")
def ai_recommend(req: RecommendRequest, db: Session = Depends(get_db)):
    return AIService.recommend(
        db=db,
        qr_token=req.qr_token,
        guest_count=req.guest_count or 2,
        budget=req.budget,
        preferences=req.preferences,
        diet=req.diet
    )


@router.post("/explain")
def ai_explain(req: ExplainRequest, db: Session = Depends(get_db)):
    return AIService.explain(
        db=db,
        qr_token=req.qr_token,
        dish_id=req.dish_id,
        question=req.question or "Explain this dish"
    )


@router.post("/compare")
def ai_compare(req: CompareRequest, db: Session = Depends(get_db)):
    return AIService.compare(
        db=db,
        qr_token=req.qr_token,
        dish_a_id=req.dish_a_id,
        dish_b_id=req.dish_b_id
    )
