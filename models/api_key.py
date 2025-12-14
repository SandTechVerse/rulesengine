from extensions import db
from datetime import datetime
import json

class ApiKey(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    key_prefix = db.Column(db.String(50), nullable=False)
    secret_key = db.Column(db.String(100), nullable=False) # In prod this should be hashed
    status = db.Column(db.String(20), default='Active') # Active, Revoked
    role = db.Column(db.String(50), default='Executor')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_used_at = db.Column(db.DateTime, nullable=True)
    permissions = db.Column(db.Text, default='[]') # JSON list
    rate_limit = db.Column(db.Integer, default=600)
    burst_limit = db.Column(db.Integer, default=50)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'key_prefix': self.key_prefix,
            'secret_key': self.secret_key, # Exposed for demo UI
            'status': self.status,
            'role': self.role,
            'created_at': self.created_at.strftime('%b %d, %Y'),
            'last_used_at': self.last_used_at.strftime('%Y-%m-%d %H:%M') if self.last_used_at else '--',
            'permissions': json.loads(self.permissions),
            'rate_limit': self.rate_limit,
            'burst_limit': self.burst_limit
        }
