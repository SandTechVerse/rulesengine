from app import create_app
from models.rules import Rule

app = create_app()
with app.app_context():
    rule = Rule.query.get(5)
    if rule and rule.conditions and 'script' in rule.conditions:
        print("--- Rule 5 Script ---")
        print(rule.conditions['script'])
        print("--- End Script ---")
    else:
        print("Rule 5 script not found or empty.")
