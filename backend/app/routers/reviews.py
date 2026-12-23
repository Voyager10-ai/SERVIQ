from typing import Optional
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.repositories.review_repository import ReviewRepository

router = APIRouter(prefix="/public/reviews", tags=["Public Reviews"])


class CreateReviewRequest(BaseModel):
    customer_name: Optional[str] = "Verified Diner"
    rating: float
    review: str


@router.get("/{dish_id}")
def get_reviews_for_dish(
    dish_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db)
):
    avg_rating, count = ReviewRepository.get_dish_rating_summary(db, dish_id)
    reviews = ReviewRepository.get_by_dish_id(db, dish_id, skip=skip, limit=limit)

    return {
        "status": "success",
        "message": "Reviews retrieved successfully",
        "dish_id": dish_id,
        "average_rating": avg_rating,
        "review_count": count,
        "reviews": [
            {
                "id": r.id,
                "customer_name": r.customer_name,
                "rating": r.rating,
                "review": r.review,
                "owner_reply": r.owner_reply,
                "created_at": r.created_at.isoformat() if r.created_at else None
            }
            for r in reviews
        ]
    }


@router.post("/{dish_id}")
def post_review_for_dish(
    dish_id: str,
    req: CreateReviewRequest,
    db: Session = Depends(get_db)
):
    review = ReviewRepository.create_review(
        db=db,
        dish_id=dish_id,
        customer_name=req.customer_name,
        rating=req.rating,
        review_text=req.review
    )
    return {
        "status": "success",
        "message": "Review submitted successfully",
        "review_id": review.id
    }
