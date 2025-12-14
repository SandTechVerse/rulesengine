from extensions import db
from datetime import datetime
import json

class AccessUser(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    role = db.Column(db.String(50), default='Viewer')
    mfa_status = db.Column(db.String(50), default='Disabled')
    mfa_method = db.Column(db.String(50), default='-')
    initials = db.Column(db.String(5), nullable=False)
    color_class = db.Column(db.String(50), default='bg-slate-100 text-slate-600')

class AccessLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    action = db.Column(db.String(100), nullable=False)
    details = db.Column(db.String(255), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    icon_color = db.Column(db.String(50), default='bg-slate-300')

class AccessConfig(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    mfa_policy = db.Column(db.String(50), default='Optional') # Optional, Role Based, Strict
    allowed_methods = db.Column(db.Text, default='[]') # JSON list

    def to_dict(self):
        return {
            'mfa_policy': self.mfa_policy,
            'allowed_methods': json.loads(self.allowed_methods)
        }
