from extensions import db
from models.settings import Settings
import json

class SettingsService:
    @staticmethod
    def get_settings():
        settings = Settings.query.get(1)
        if not settings:
            # Default Settings
            default_triggers = [
                {"type": "Workflow Failure", "severity": "Critical", "email": True, "webhook": True, "in_app": True},
                {"type": "Rule Execution Warning", "severity": "Warning", "email": False, "webhook": True, "in_app": True},
                {"type": "System Alert", "severity": "High", "email": True, "webhook": False, "in_app": True},
                {"type": "Successful Deployment", "severity": "Info", "email": False, "webhook": False, "in_app": True}
            ]
            
            settings = Settings(
                id=1,
                email_config=json.dumps({"enabled": True, "recipients": "admin@treerules.io", "frequency": "Real-time"}),
                webhook_config=json.dumps({"enabled": False, "url": ""}),
                in_app_config=json.dumps({"enabled": True}),
                event_triggers=json.dumps(default_triggers)
            )
            db.session.add(settings)
            db.session.commit()
        return settings

    @staticmethod
    def update_settings(data):
        settings = SettingsService.get_settings()
        
        if 'email_config' in data:
            settings.email_config = json.dumps(data['email_config'])
        if 'webhook_config' in data:
            settings.webhook_config = json.dumps(data['webhook_config'])
        if 'in_app_config' in data:
            settings.in_app_config = json.dumps(data['in_app_config'])
        if 'event_triggers' in data:
            settings.event_triggers = json.dumps(data['event_triggers'])
            
        db.session.commit()
        return settings
