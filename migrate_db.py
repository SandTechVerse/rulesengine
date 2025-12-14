
from app import create_app, db
from sqlalchemy import text
import sqlite3

def migrate():
    app = create_app()
    with app.app_context():
        try:
            # Check if column exists first
            with db.engine.connect() as conn:
                try:
                    conn.execute(text('SELECT structure FROM schema_parameters LIMIT 1'))
                    print("Column 'structure' already exists.")
                except Exception:
                    print("Adding 'structure' column...")
                    conn.execute(text('ALTER TABLE schema_parameters ADD COLUMN structure TEXT'))
                    conn.commit()
                    print("Migration successful.")
        except Exception as e:
            print(f"Migration failed: {e}")

if __name__ == '__main__':
    migrate()
