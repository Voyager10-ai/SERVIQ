from app.database import SessionLocal
from app.models.user import User
from app.models.restaurant import Restaurant
from app.models.floor import Floor
from app.models.table import Table
from app.utils.security import hash_password
import uuid

def seed_db():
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
            
            print("Creating restaurant...")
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
            
            print("Creating sample floor & tables...")
            floor = Floor(
                id=str(uuid.uuid4()),
                restaurant_id=restaurant.id,
                name="Main Hall",
                width=800,
                height=600,
                grid_size=20
            )
            session.add(floor)
            session.commit()
            
            tables = [
                Table(id=str(uuid.uuid4()), floor_id=floor.id, restaurant_id=restaurant.id, table_number="T1", seats=4, shape="rectangle", x_position=100, y_position=100, status="Available"),
                Table(id=str(uuid.uuid4()), floor_id=floor.id, restaurant_id=restaurant.id, table_number="T2", seats=2, shape="circle", x_position=300, y_position=100, status="Occupied"),
                Table(id=str(uuid.uuid4()), floor_id=floor.id, restaurant_id=restaurant.id, table_number="T3", seats=6, shape="rectangle", x_position=100, y_position=300, status="Available"),
            ]
            session.add_all(tables)
            session.commit()
            
            print("Guest profile created successfully!")
            print("Email: guest@serviq.com")
            print("Password: guest123")
        else:
            print("Guest profile already exists.")
            print("Email: guest@serviq.com")
            print("Password: guest123")
    except Exception as e:
        print(f"Error: {e}")
        session.rollback()
    finally:
        session.close()

if __name__ == "__main__":
    seed_db()
