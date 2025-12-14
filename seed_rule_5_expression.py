from app import create_app
from extensions import db
from models.rules import Rule
import json

app = create_app()

with app.app_context():
    print("Seeding Rule 5 Expression...")
    
    rule = Rule.query.get(5)
    if not rule:
        print("Rule 5 not found!")
        exit(1)

    print(f"Found Rule 5: {rule.name}")

    # Set category to expression
    rule.category = 'expression'
    
    # Set the script in conditions
    script_content = """import datetime

def evaluate(context):
    customer_tier = context.get('customer_tier')
    cart_total = float(context.get('cart_total', 0))
    is_holiday = context.get('is_holiday')

    print(f"Evaluating for Tier: {customer_tier}, Total: {cart_total}")

    if customer_tier == 'GOLD' and cart_total > 100:
        return {
            "action": "apply_discount",
            "discount_percent": 20,
            "message": "Gold Tier Holiday Bonus!"
        }
    
    return {
        "action": "standard_price",
        "message": "No discount applied"
    }
"""
    rule.conditions = {
        "script": script_content
    }
    
    # Clear actions as expression rules usually return action in output, or handle differently
    rule.actions = [] 

    db.session.commit()
    print("Rule 5 updated to Expression type with script.")
