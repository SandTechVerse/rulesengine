from app import create_app
from extensions import db
from models.data_config import SchemaParameter, Dataset, DataSource
from models.rules import Rule

app = create_app()

with app.app_context():
    print("Seeding Rule 5 Data...")
    
    rule = Rule.query.get(5)
    if not rule:
        print("Rule 5 not found!")
        exit(1)

    print(f"Found Rule 5: {rule.name}")

    # 1. Clear existing config for Rule 5
    SchemaParameter.query.filter_by(rule_id=5).delete()
    Dataset.query.filter_by(rule_id=5).delete()
    db.session.commit()

    # 2. Add Schema Parameters
    params = [
        SchemaParameter(rule_id=5, name="customer_tier", type="String", default_value="GOLD", required=True),
        SchemaParameter(rule_id=5, name="cart_total", type="Decimal", default_value="150.00", required=True),
        SchemaParameter(rule_id=5, name="is_holiday", type="Boolean", default_value="false", required=False),
    ]
    db.session.add_all(params)
    
    # ensure a data source exists
    ds = DataSource.query.first()
    if not ds:
        ds = DataSource(name="MainDB", type="SQL", connection_string="sqlite:///main.db", status="active")
        db.session.add(ds)
        db.session.commit()
    
    # 3. Add Dataset
    datasets = [
        Dataset(rule_id=5, name="recent_orders", type="Table", object_name="orders", data_source_id=ds.id),
        Dataset(rule_id=5, name="loyalty_profile", type="View", object_name="v_loyalty", data_source_id=ds.id)
    ]
    db.session.add_all(datasets)
    
    db.session.commit()
    print("Seeding Complete.")
    print(f"Added {len(params)} parameters and {len(datasets)} datasets.")
