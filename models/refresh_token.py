from extensions import db
from datetime import datetime
import secrets

class RefreshToken(db.Model):
    __tablename__ = 'refresh_tokens'
    
    id = db.Column(db.Integer, primary_key=True)
    token = db.Column(db.String(64), unique=True, nullable=False, index=True)
    api_key_id = db.Column(db.Integer, db.ForeignKey('api_key.id', ondelete='CASCADE'), nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    revoked = db.Column(db.Boolean, default=False)
    
    # Relationship
    api_key = db.relationship('ApiKey', backref=db.backref('refresh_tokens', lazy=True, cascade='all, delete-orphan'))
    
    @staticmethod
    def generate_token():
        """Generate a secure random refresh token"""
        return secrets.token_urlsafe(48)
    
    def is_valid(self):
        """Check if refresh token is valid (not expired, not revoked)"""
        return not self.revoked and self.expires_at > datetime.utcnow()
    
    def to_dict(self):
        return {
            'id': self.id,
            'token': self.token,
            'api_key_id': self.api_key_id,
            'expires_at': self.expires_at.isoformat(),
            'created_at': self.created_at.isoformat(),
            'revoked': self.revoked
        }
