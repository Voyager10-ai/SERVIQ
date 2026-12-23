from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc, case
from app.models.kitchen_station import KitchenStation
from app.models.order import Order, OrderItem
from app.models.audit_log import AuditLog


class KitchenRepository:

    # --- Kitchen Station CRUD ---
    @staticmethod
    def get_stations_by_restaurant(db: Session, restaurant_id: str) -> List[KitchenStation]:
        return db.query(KitchenStation).filter(
            KitchenStation.restaurant_id == restaurant_id
        ).order_by(KitchenStation.name).all()

    @staticmethod
    def get_station_by_id(db: Session, station_id: str) -> Optional[KitchenStation]:
        return db.query(KitchenStation).filter(KitchenStation.id == station_id).first()

    @staticmethod
    def create_station(db: Session, restaurant_id: str, name: str, description: Optional[str] = None, is_active: bool = True) -> KitchenStation:
        station = KitchenStation(
            restaurant_id=restaurant_id,
            name=name,
            description=description,
            is_active=is_active
        )
        db.add(station)
        db.commit()
        db.refresh(station)
        return station

    @staticmethod
    def update_station(db: Session, station_id: str, name: Optional[str] = None, description: Optional[str] = None, is_active: Optional[bool] = None) -> Optional[KitchenStation]:
        station = KitchenRepository.get_station_by_id(db, station_id)
        if not station:
            return None
        if name is not None:
            station.name = name
        if description is not None:
            station.description = description
        if is_active is not None:
            station.is_active = is_active
        db.commit()
        db.refresh(station)
        return station

    @staticmethod
    def delete_station(db: Session, station_id: str) -> bool:
        station = KitchenRepository.get_station_by_id(db, station_id)
        if not station:
            return False
        db.delete(station)
        db.commit()
        return True

    # --- KDS Orders Querying ---
    @staticmethod
    def get_kitchen_orders(
        db: Session,
        restaurant_id: str,
        statuses: Optional[List[str]] = None,
        station_id: Optional[str] = None,
        priority_filter: Optional[str] = None,
        sort_by: str = "oldest"
    ) -> List[Order]:
        query = db.query(Order).filter(Order.restaurant_id == restaurant_id)

        if statuses:
            query = query.filter(Order.status.in_(statuses))

        if priority_filter:
            query = query.filter(Order.priority == priority_filter)

        if station_id:
            # Filter orders that contain at least one item assigned to this station
            query = query.join(Order.items).filter(OrderItem.station_id == station_id).distinct()

        # Ordering priority: urgent > high > normal
        priority_case = case(
            (Order.priority == "urgent", 1),
            (Order.priority == "high", 2),
            (Order.priority == "normal", 3),
            else_=4
        )

        if sort_by == "newest":
            query = query.order_by(desc(Order.created_at))
        elif sort_by == "priority":
            query = query.order_by(priority_case, asc(Order.created_at))
        elif sort_by == "table":
            query = query.order_by(asc(Order.table_id), asc(Order.created_at))
        else: # "oldest" (default)
            query = query.order_by(asc(Order.created_at))

        return query.all()

    @staticmethod
    def get_audit_logs(db: Session, entity_id: str) -> List[AuditLog]:
        return db.query(AuditLog).filter(AuditLog.entity_id == entity_id).order_by(desc(AuditLog.timestamp)).all()
