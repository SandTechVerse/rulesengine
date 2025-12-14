from extensions import db
from datetime import datetime
import json

class Settings(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email_config = db.Column(db.Text, default='{}') # JSON string
    webhook_config = db.Column(db.Text, default='{}') # JSON string
    in_app_config = db.Column(db.Text, default='{}') # JSON string
    event_triggers = db.Column(db.Text, default='[]') # JSON string of list

    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'email_config': json.loads(self.email_config),
            'webhook_config': json.loads(self.webhook_config),
            'in_app_config': json.loads(self.in_app_config),
            'event_triggers': json.loads(self.event_triggers),
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
