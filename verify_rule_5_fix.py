from app import create_app
from services.rule_engine import SimpleRuleEngine
from models.rules import Rule
import json

app = create_app()

context_data = {
    "customer_tier": {
        "code": "GOLD",
        "name": "gold",
        "eligibility": {
            "min_lifetime_spend": 100000,
            "min_orders": 50
        },
        "level": 4,
        "status": "active"
    },
    "cart_total": 190,
    "is_holiday": False,
    "previous_order_count": 10
}

with app.app_context():
    print("--- Verifying Rule 5 ---")
    rule = Rule.query.get(5)
    engine = SimpleRuleEngine()
    
    print("\n1. Testing with Correct Payload (dot notation support check)...")
    # We pass the context directly as the engine expects (simulating the 'context' extraction being done correctly)
    result = engine.evaluate(rule, context_data)
    
    print(f"Result: {result.get('result')}")
    print("Logs:")
    for log in result.get('logs', []):
        print(f" - {log['name']}: {log['status']}")
        
    print(f"Action: {result.get('action')}")
    print(f"Actions: {result.get('actions')}")
        
    if result['result'] and result['action']:
        print("\nSUCCESS: Rule executed and returned action!")
    else:
        print("\nFAILURE: Rule did not produce expected output.")
