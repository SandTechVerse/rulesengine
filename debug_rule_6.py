
from app import create_app, db
from models.data_config import SchemaParameter

def inspect_rule_6():
    app = create_app()
    with app.app_context():
        params = SchemaParameter.query.filter_by(rule_id=6).all()
        for p in params:
            print(f"ID: {p.id}, Name: {p.name}, Structure: {p.structure}")

if __name__ == '__main__':
    inspect_rule_6()
