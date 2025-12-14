from extensions import db
from models.api_key import ApiKey
from datetime import datetime
import json
import uuid

class ApiKeyService:
    @staticmethod
    def get_dashboard_data():
        # Seeding disabled - create keys manually via UI
        # if ApiKey.query.count() == 0:
        #     # Seed Data
        #     keys = [
        #         ApiKey(name="Billing Service", key_prefix="pk_live_...9f2A", secret_key="sk_live_billing_123", status="Active", role="Executor", created_at=datetime(2023, 10, 24), last_used_at=datetime.utcnow(), permissions=json.dumps(["workflow:execute"]), rate_limit=1000, burst_limit=100),
        #         ApiKey(name="Analytics Feed", key_prefix="pk_live_...8b3C", secret_key="sk_live_analytics_456", status="Active", role="Read-Only", created_at=datetime(2023, 9, 12), last_used_at=datetime.utcnow(), permissions=json.dumps(["workflow:read"]), rate_limit=600, burst_limit=50),
        #         ApiKey(name="Dev Team A", key_prefix="pk_test_...1x9D", secret_key="sk_test_dev_789", status="Active", role="Admin", created_at=datetime(2023, 8, 5), last_used_at=datetime.utcnow(), permissions=json.dumps(["workflow:execute", "workflow:read", "rules:write"]), rate_limit=3000, burst_limit=200),
        #         ApiKey(name="Legacy System", key_prefix="pk_live_...7z1B", secret_key="sk_live_legacy_000", status="Revoked", role="Executor", created_at=datetime(2023, 1, 10), last_used_at=None, permissions=json.dumps(["workflow:execute"]), rate_limit=600, burst_limit=50)
        #     ]
        #     db.session.add_all(keys)
        #     db.session.commit()
            
        keys = ApiKey.query.order_by(ApiKey.created_at.desc()).all()
        
        # Calculate statistics from execution logs
        from models.execution import ExecutionLog
        from datetime import timedelta
        
        # Active keys count
        active_keys_count = ApiKey.query.filter_by(status='Active').count()
        
        # Total API calls in last 24 hours
        twenty_four_hours_ago = datetime.utcnow() - timedelta(hours=24)
        total_api_calls_24h = ExecutionLog.query.filter(
            ExecutionLog.timestamp >= twenty_four_hours_ago
        ).count()
        
        # Throttled requests (429 responses) - we'll need to add this tracking
        # For now, return 0 as we don't track this yet
        throttled_requests = 0
        
        return {
            'keys': [k.to_dict() for k in keys],
            'stats': {
                'active_keys': active_keys_count,
                'total_api_calls_24h': total_api_calls_24h,
                'throttled_requests': throttled_requests
            }
        }

    @staticmethod
    def create_key():
        new_key_str = f"sk_live_{uuid.uuid4().hex[:16]}"
        prefix = f"pk_live_...{uuid.uuid4().hex[:4]}"
        
        key = ApiKey(
            name="New API Key",
            key_prefix=prefix,
            secret_key=new_key_str,
            status="Active",
            role="Executor",
            permissions=json.dumps(["workflow:read"])
        )
        db.session.add(key)
        db.session.commit()
        return key.to_dict()

    @staticmethod
    def update_key(key_id, data):
        key = ApiKey.query.get(key_id)
        if key:
            if 'name' in data: key.name = data['name']
            if 'role' in data: key.role = data['role']
            if 'rate_limit' in data: key.rate_limit = int(data['rate_limit'])
            if 'burst_limit' in data: key.burst_limit = int(data['burst_limit'])
            if 'permissions' in data: key.permissions = json.dumps(data['permissions'])
            db.session.commit()
            return key.to_dict()
        return None

    @staticmethod
    def revoke_key(key_id):
        key = ApiKey.query.get(key_id)
        if key:
            key.status = 'Revoked'
            db.session.commit()
            return key.to_dict()
        return None

    @staticmethod
    def validate_key(secret_key):
        """
        Validates the secret key.
        Returns the ApiKey object if valid and Active, else None.
        Updates last_used_at.
        """
        key = ApiKey.query.filter_by(secret_key=secret_key).first()
        if key and key.status == 'Active':
            key.last_used_at = datetime.utcnow()
            db.session.commit()
            return key
        return None
