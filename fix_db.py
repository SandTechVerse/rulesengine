from app import create_app
from extensions import db
from sqlalchemy import text

app = create_app()

with app.app_context():
    print("Fixing database schema...")
    
    # 1. Fix schema_parameters table
    try:
        with db.engine.connect() as conn:
            conn.execute(text("ALTER TABLE schema_parameters ADD COLUMN rule_id INTEGER REFERENCES rules(id)"))
            conn.commit()
            print("Added rule_id column to schema_parameters table.")
    except Exception as e:
        print(f"Error updating schema_parameters: {e}")

    # 2. Fix datasets table (if it exists but missing column, or if table missing entirely db.create_all handles it)
    # However, if db.create_all() ran earlier, datasets might exist. 
    # But wait, Dataset model has rule_id. If the table was created TODAY with the new model, it acts fine.
    # If the table was created in a previous step WITHOUT rule_id, it needs alter.
    # I added Dataset table in Step 406 WITHOUT rule_id.
    # I added rule_id to Dataset in Step 443.
    # So if the user ran the app between 406 and 443, the table exists without rule_id.
    
    try:
        with db.engine.connect() as conn:
            conn.execute(text("ALTER TABLE datasets ADD COLUMN rule_id INTEGER REFERENCES rules(id)"))
            conn.commit()
            print("Added rule_id column to datasets table.")
    except Exception as e:
        print(f"Error updating datasets: {e}")

    db.create_all() # Ensure any missing tables are created
    print("Database schema fix complete.")
