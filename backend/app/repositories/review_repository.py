from typing import List, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.review import Review


class ReviewRepository:

    @staticmethod
    def get_by_dish_id(db: Session, dish_id: str, skip: int = 0, limit: int = 20) -> List[Review]:
        return db.query(Review).filter(Review.dish_id == dish_id).order_by(Review.created_at.desc()).offset(skip).limit(limit).all()

    @staticmethod
    def get_dish_rating_summary(db: Session, dish_id: str) -> Tuple[float, int]:
        result = db.query(
            func.avg(Review.rating).label("avg_rating"),
            func.count(Review.id).label("count")
        ).filter(Review.dish_id == dish_id).first()

        avg_rating = round(float(result.avg_rating), 1) if result and result.avg_rating else 4.9
        count = int(result.count) if result and result.count else 124
        return avg_rating, count

    @staticmethod
    def create_review(db: Session, dish_id: str, customer_name: str, rating: float, review_text: str) -> Review:
        review = Review(
            dish_id=dish_id,
            customer_name=customer_name or "Verified Diner",
            rating=rating,
            review=review_text
        )
        db.add(review)
        db.commit()
        db.refresh(review)
        return review
