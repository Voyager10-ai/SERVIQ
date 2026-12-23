from sqlalchemy import text
from app.database import engine

def sync_schema():
    with engine.connect() as conn:
        print("Migrating PostgreSQL tables with Phase 5 Part 2 columns...")
        
        # Categories table
        conn.execute(text("ALTER TABLE categories ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'Published';"))

        # Restaurants table
        conn.execute(text("ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS operating_status VARCHAR(20) DEFAULT 'OPEN';"))

        # Dishes table
        conn.execute(text("ALTER TABLE dishes ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'Published';"))
        conn.execute(text("ALTER TABLE dishes ADD COLUMN IF NOT EXISTS recommended BOOLEAN DEFAULT FALSE;"))
        conn.execute(text("ALTER TABLE dishes ADD COLUMN IF NOT EXISTS new_arrival BOOLEAN DEFAULT FALSE;"))

        # Nutrition table
        conn.execute(text("ALTER TABLE nutrition ADD COLUMN IF NOT EXISTS fiber FLOAT NULL;"))
        conn.execute(text("ALTER TABLE nutrition ADD COLUMN IF NOT EXISTS sugar FLOAT NULL;"))
        conn.execute(text("ALTER TABLE nutrition ADD COLUMN IF NOT EXISTS sodium FLOAT NULL;"))

        # Combos table
        conn.execute(text("ALTER TABLE combos ADD COLUMN IF NOT EXISTS availability VARCHAR(30) DEFAULT 'Available';"))
        conn.execute(text("ALTER TABLE combos ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;"))

        # Kitchen Stations table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS kitchen_stations (
                id VARCHAR(36) PRIMARY KEY,
                restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE,
                name VARCHAR(100) NOT NULL,
                description TEXT,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Users table updates
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'owner';"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_id VARCHAR(50) NULL;"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE SET NULL;"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS kitchen_station_id VARCHAR(36) REFERENCES kitchen_stations(id) ON DELETE SET NULL;"))

        # Reviews table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS reviews (
                id VARCHAR(36) PRIMARY KEY,
                dish_id VARCHAR(36) REFERENCES dishes(id) ON DELETE CASCADE,
                customer_name VARCHAR(100) DEFAULT 'Verified Diner',
                rating FLOAT DEFAULT 5.0,
                review TEXT,
                owner_reply TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Tables table updates
        conn.execute(text("ALTER TABLE tables ADD COLUMN IF NOT EXISTS waiter_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL;"))

        # Orders table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS orders (
                id VARCHAR(36) PRIMARY KEY,
                restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE,
                table_id VARCHAR(36) REFERENCES tables(id) ON DELETE CASCADE,
                waiter_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
                status VARCHAR(50) DEFAULT 'Waiting for Order',
                total_amount FLOAT DEFAULT 0.0,
                tax_amount FLOAT DEFAULT 0.0,
                notes TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Order Items snapshots
        conn.execute(text("ALTER TABLE order_items ADD COLUMN IF NOT EXISTS dish_name_snapshot VARCHAR(255);"))
        conn.execute(text("ALTER TABLE order_items ADD COLUMN IF NOT EXISTS unit_price_snapshot FLOAT;"))

        # Audit logs enhanced fields
        conn.execute(text("ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE;"))
        conn.execute(text("ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS branch_id VARCHAR(36);"))
        conn.execute(text("ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS reason TEXT;"))
        conn.execute(text("ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS ip_address VARCHAR(100);"))

        # Orders new columns for KDS
        conn.execute(text("ALTER TABLE orders ALTER COLUMN table_id DROP NOT NULL;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number INTEGER DEFAULT 1;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS guest_count INTEGER NULL;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'normal';"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMP WITH TIME ZONE NULL;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMP WITH TIME ZONE NULL;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS preparation_started_at TIMESTAMP WITH TIME ZONE NULL;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS ready_at TIMESTAMP WITH TIME ZONE NULL;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS served_at TIMESTAMP WITH TIME ZONE NULL;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE NULL;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE NULL;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancellation_reason TEXT NULL;"))
        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(100) NULL;"))

        # Order Items table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS order_items (
                id VARCHAR(36) PRIMARY KEY,
                order_id VARCHAR(36) REFERENCES orders(id) ON DELETE CASCADE,
                dish_id VARCHAR(36) REFERENCES dishes(id) ON DELETE CASCADE,
                quantity INTEGER DEFAULT 1,
                unit_price FLOAT NOT NULL,
                subtotal FLOAT NOT NULL,
                special_instructions VARCHAR(255),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Order Items new columns for KDS
        conn.execute(text("ALTER TABLE order_items ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'Pending';"))
        conn.execute(text("ALTER TABLE order_items ADD COLUMN IF NOT EXISTS station_id VARCHAR(36) REFERENCES kitchen_stations(id) ON DELETE SET NULL;"))

        # Order Timelines table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS order_timelines (
                id VARCHAR(36) PRIMARY KEY,
                order_id VARCHAR(36) REFERENCES orders(id) ON DELETE CASCADE,
                status VARCHAR(50) NOT NULL,
                event_note VARCHAR(255),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Audit Logs table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS audit_logs (
                id VARCHAR(36) PRIMARY KEY,
                user_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
                action VARCHAR(100) NOT NULL,
                entity_type VARCHAR(50) NOT NULL,
                entity_id VARCHAR(36) NOT NULL,
                old_value TEXT,
                new_value TEXT,
                timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Table Sessions table (Phase 5 Part 3 & 4)
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS table_sessions (
                id VARCHAR(36) PRIMARY KEY,
                restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE,
                table_id VARCHAR(36) REFERENCES tables(id) ON DELETE CASCADE,
                session_number INTEGER DEFAULT 1000,
                status VARCHAR(30) DEFAULT 'OPEN',
                guest_count INTEGER DEFAULT 2,
                waiter_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
                started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                bill_requested_at TIMESTAMP WITH TIME ZONE NULL,
                billing_started_at TIMESTAMP WITH TIME ZONE NULL,
                closed_at TIMESTAMP WITH TIME ZONE NULL,
                notes VARCHAR(500) NULL,
                closed_reason VARCHAR(255) NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Table Sessions columns migration (Phase 5 Part 4)
        conn.execute(text("ALTER TABLE table_sessions ADD COLUMN IF NOT EXISTS bill_requested_at TIMESTAMP WITH TIME ZONE NULL;"))
        conn.execute(text("ALTER TABLE table_sessions ADD COLUMN IF NOT EXISTS billing_started_at TIMESTAMP WITH TIME ZONE NULL;"))
        conn.execute(text("ALTER TABLE table_sessions ADD COLUMN IF NOT EXISTS notes VARCHAR(500) NULL;"))
        conn.execute(text("ALTER TABLE table_sessions ADD COLUMN IF NOT EXISTS closed_reason VARCHAR(255) NULL;"))

        # Notifications table (Phase 5 Part 3)
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS notifications (
                id VARCHAR(36) PRIMARY KEY,
                restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE,
                user_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
                role_target VARCHAR(30) DEFAULT 'all',
                type VARCHAR(50) NOT NULL,
                title VARCHAR(200) NOT NULL,
                message TEXT NOT NULL,
                is_read BOOLEAN DEFAULT FALSE,
                order_id VARCHAR(36) REFERENCES orders(id) ON DELETE CASCADE,
                table_id VARCHAR(36) REFERENCES tables(id) ON DELETE CASCADE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Kitchen Stations columns migration
        conn.execute(text("ALTER TABLE kitchen_stations ADD COLUMN IF NOT EXISTS is_disabled BOOLEAN DEFAULT FALSE;"))
        conn.execute(text("ALTER TABLE kitchen_stations ADD COLUMN IF NOT EXISTS disabled_reason TEXT NULL;"))

        # Staff Statuses table (Phase 5 Part 5)
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS staff_statuses (
                id VARCHAR(36) PRIMARY KEY,
                user_id VARCHAR(36) UNIQUE REFERENCES users(id) ON DELETE CASCADE,
                restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE,
                status VARCHAR(20) DEFAULT 'AVAILABLE',
                break_requested_at TIMESTAMP WITH TIME ZONE NULL,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Operational Alerts table (Phase 5 Part 5)
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS operational_alerts (
                id VARCHAR(36) PRIMARY KEY,
                restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE,
                type VARCHAR(50) NOT NULL,
                priority VARCHAR(20) DEFAULT 'ATTENTION',
                title VARCHAR(255) NOT NULL,
                message VARCHAR(500) NOT NULL,
                related_table_id VARCHAR(36) REFERENCES tables(id) ON DELETE SET NULL,
                related_order_id VARCHAR(36) REFERENCES orders(id) ON DELETE SET NULL,
                related_user_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
                is_read BOOLEAN DEFAULT FALSE,
                is_resolved BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                resolved_at TIMESTAMP WITH TIME ZONE NULL,
                resolved_by VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL
            );
        """))

        # Staff Shifts table (Phase 5 Part 5)
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS staff_shifts (
                id VARCHAR(36) PRIMARY KEY,
                user_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
                restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE,
                started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                ended_at TIMESTAMP WITH TIME ZONE NULL,
                status VARCHAR(20) DEFAULT 'ACTIVE'
            );
        """))

        # Tax Settings table (Phase 6 Part 1)
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS tax_settings (
                id VARCHAR(36) PRIMARY KEY,
                restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE,
                name VARCHAR(50) NOT NULL,
                rate FLOAT DEFAULT 2.5,
                tax_type VARCHAR(20) DEFAULT 'PERCENTAGE',
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Bills table (Phase 6 Part 1)
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS bills (
                id VARCHAR(36) PRIMARY KEY,
                restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE,
                branch_id VARCHAR(36) NULL,
                table_id VARCHAR(36) REFERENCES tables(id) ON DELETE CASCADE,
                session_id VARCHAR(36) REFERENCES table_sessions(id) ON DELETE CASCADE,
                bill_number VARCHAR(100) UNIQUE NOT NULL,
                subtotal FLOAT DEFAULT 0.0,
                discount_type VARCHAR(20) DEFAULT 'NONE',
                discount_value FLOAT DEFAULT 0.0,
                discount_amount FLOAT DEFAULT 0.0,
                discount_reason VARCHAR(255) NULL,
                service_charge_rate FLOAT DEFAULT 0.0,
                service_charge_amount FLOAT DEFAULT 0.0,
                taxable_amount FLOAT DEFAULT 0.0,
                tax_rate FLOAT DEFAULT 0.0,
                tax_amount FLOAT DEFAULT 0.0,
                tax_breakdown JSON NULL,
                rounding_amount FLOAT DEFAULT 0.0,
                grand_total FLOAT DEFAULT 0.0,
                currency VARCHAR(10) DEFAULT 'INR',
                status VARCHAR(30) DEFAULT 'GENERATED',
                cancellation_reason VARCHAR(255) NULL,
                version INTEGER DEFAULT 1,
                created_by VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Bill Items table (Phase 6 Part 1)
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS bill_items (
                id VARCHAR(36) PRIMARY KEY,
                bill_id VARCHAR(36) REFERENCES bills(id) ON DELETE CASCADE,
                order_id VARCHAR(36) REFERENCES orders(id) ON DELETE CASCADE,
                order_item_id VARCHAR(36) REFERENCES order_items(id) ON DELETE CASCADE,
                dish_id VARCHAR(36) REFERENCES dishes(id) ON DELETE CASCADE,
                dish_name_snapshot VARCHAR(255) NOT NULL,
                quantity INTEGER DEFAULT 1,
                unit_price FLOAT NOT NULL,
                subtotal FLOAT NOT NULL,
                discount_amount FLOAT DEFAULT 0.0,
                taxable_amount FLOAT DEFAULT 0.0,
                tax_amount FLOAT DEFAULT 0.0,
                total_amount FLOAT DEFAULT 0.0,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
        """))

        # Payments table (Phase 6 Part 2)
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS payments (
                id VARCHAR(36) PRIMARY KEY,
                restaurant_id VARCHAR(36) REFERENCES restaurants(id) ON DELETE CASCADE,
                branch_id VARCHAR(36) NULL,
                bill_id VARCHAR(36) REFERENCES bills(id) ON DELETE CASCADE,
                session_id VARCHAR(36) REFERENCES table_sessions(id) ON DELETE CASCADE,
                payment_reference VARCHAR(100) UNIQUE NOT NULL,
                payment_method VARCHAR(30) DEFAULT 'UPI',
                amount FLOAT DEFAULT 0.0,
                currency VARCHAR(10) DEFAULT 'INR',
                status VARCHAR(30) DEFAULT 'PENDING',
                provider VARCHAR(50) DEFAULT 'CASH',
                provider_transaction_id VARCHAR(100) UNIQUE NULL,
                failure_reason VARCHAR(255) NULL,
                cash_received FLOAT NULL,
                change_given FLOAT NULL,
                idempotency_key VARCHAR(100) UNIQUE NULL,
                created_by VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                completed_at TIMESTAMP WITH TIME ZONE NULL
            );
        """))

        conn.commit()
        print("Database schema migration completed successfully!")

if __name__ == "__main__":
    sync_schema()
