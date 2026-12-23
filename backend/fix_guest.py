from app.database import SessionLocal, engine, Base
from app.models.user import User
from app.models.restaurant import Restaurant
from app.models.floor import Floor
from app.models.table import Table
from app.utils.security import hash_password
import uuid

def fix_db():
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    try:
        user = session.query(User).filter(User.email == "guest@serviq.com").first()
        if not user:
            print("Creating guest user...")
            user_id = str(uuid.uuid4())
            user = User(
                id=user_id,
                email="guest@serviq.com",
                full_name="Guest User",
                hashed_password=hash_password("guest123"),
                is_active=True,
                has_onboarded=True
            )
            session.add(user)
            session.commit()
            session.refresh(user)
        else:
            print("Updating guest user password...")
            user.hashed_password = hash_password("guest123")
            user.has_onboarded = True
            user.is_active = True
            session.commit()

        restaurant = session.query(Restaurant).filter(Restaurant.user_id == user.id).first()
        if not restaurant:
            print("Creating restaurant for guest user...")
            restaurant = Restaurant(
                id=str(uuid.uuid4()),
                user_id=user.id,
                restaurant_name="Serviq Demo Restro",
                restaurant_type="Cafe",
                owner_name="Guest User",
                email="guest@serviq.com",
                phone="+1234567890",
                address="123 Demo St",
                city="Demo City",
                state="DS",
                country="Demo Country",
                currency="USD",
                timezone="UTC",
                opening_time="09:00",
                closing_time="22:00"
            )
            session.add(restaurant)
            session.commit()

        print("Guest profile reset successfully!")
        print("Email: guest@serviq.com")
        print("Password: guest123")
    except Exception as e:
        print(f"Error: {e}")
        session.rollback()
    finally:
        session.close()

if __name__ == "__main__":
    fix_db()
