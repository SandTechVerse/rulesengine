from app import create_app
from services.execution_service import ExecutionService
import json

app = create_app()

# This payload mimics the user's request (no "context" wrapper)
raw_payload = {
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
    print("--- Verifying Flexible Payload API Logic ---")
    
    # We simulate the API logic here
    # 1. API receives raw_payload
    # 2. Logic: context = data.get('context') or data
    
    context = raw_payload.get('context')
    if context is None:
        context = raw_payload
        print("Logic Check: 'context' key missing, using full body as context. [OK]")
    else:
        print("Logic Check: 'context' key found. [unexpected for this test]")

    # Execute
    result = ExecutionService.execute_rule(5, context)
    
    print(f"\nResult: {result.get('result')}")
    print(f"Action: {result.get('action')}")
    
    if result.get('result') and result.get('action'):
        print("\nSUCCESS: Rule executed with flexible payload!")
    else:
        print("\nFAILURE: Rule did not produce expected output.")
        print("Logs:")
        for log in result.get('logs', []):
            print(f" - {log['name']}: {log['status']}")
