from app import create_app
from extensions import db
from models.api_key import ApiKey
from models.access import AccessUser, AccessLog, AccessConfig
from models.settings import Settings
from services.api_key_service import ApiKeyService
from services.access_service import AccessService
from services.settings_service import SettingsService
import os

app = create_app()

with app.app_context():
    db_path = os.path.join(os.path.abspath(os.path.dirname(__file__)), 'rules.db')
    print(f"Database path: {db_path}")
    
    print("Creating tables...")
    db.create_all()
    
    print("Seeding Settings...")
    try:
        SettingsService.get_settings()
        print("Settings seeded.")
    except Exception as e:
        print(f"Error seeding settings: {e}")
    
    print("Seeding Access Data...")
    try:
        AccessService.get_dashboard_data()
        print("Access data seeded.")
    except Exception as e:
        print(f"Error seeding access data: {e}")
    
    print("Seeding API Keys...")
    try:
        ApiKeyService.get_dashboard_data()
        print("API Keys seeded.")
    except Exception as e:
        print(f"Error seeding API keys: {e}")

    print("Seeding Rules content...")
    try:
        # Create Rules Seed Data
        # 1. Create Workflow
        from models.workflow import Workflow
        workflow = Workflow.query.filter_by(name="Global Pricing Workflow").first()
        if not workflow:
            workflow = Workflow(name="Global Pricing Workflow", status="Published", schema_json="{}")
            db.session.add(workflow)
            db.session.commit()

        # 2. Create Rule Groups
        from models.rules import RuleGroup, Rule
        
        # Check if already seeded
        if RuleGroup.query.count() == 0:
            # L1 Groups
            us_region = RuleGroup(name="US Region", workflow_id=workflow.id, level=0)
            eu_region = RuleGroup(name="EU Region", workflow_id=workflow.id, level=0)
            db.session.add_all([us_region, eu_region])
            db.session.commit()

            # L2 Group
            east_coast = RuleGroup(name="East Coast Logic", parent_group_id=us_region.id, level=1)
            west_coast = RuleGroup(name="West Coast Logic", parent_group_id=us_region.id, level=1)
            db.session.add_all([east_coast, west_coast])
            db.session.commit()

            # 3. Create Rules
            ny_tax_rule = Rule(
                group_id=east_coast.id, 
                name="NY Sales Tax", 
                description="Applies standard state tax for New York residents on non-exempt items.",
                priority=10,
                status="Active",
                conditions={
                    "all": [
                        {"fact": "shipping_address.state", "operator": "equal", "value": "NY"},
                        {"fact": "product.category", "operator": "notIn", "value": ["Gift Cards", "Digital Services"]}
                    ]
                },
                actions={
                    "type": "apply_tax_rate",
                    "params": {"rate": 8.875, "code": "TAX-US-NY-STD", "name": "NY State Sales Tax"}
                }
            )
            
            ma_exempt_rule = Rule(
                group_id=east_coast.id,
                name="MA Exemptions",
                description="Tax exemptions for MA",
                priority=5,
                status="Active",
                conditions={},
                actions={}
            )

            db.session.add_all([ny_tax_rule, ma_exempt_rule])
            
            db.session.commit()
            print("Rules content seeded!")
        else:
            print("Rules content already exists.")
    except Exception as e:
        print(f"Error seeding Rules: {e}")
    
    print("Database processing complete.")
