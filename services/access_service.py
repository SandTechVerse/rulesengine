from extensions import db
from models.access import AccessUser, AccessLog, AccessConfig
from datetime import datetime
import json

class AccessService:
    @staticmethod
    def get_dashboard_data():
        # Ensure Default Config exists
        config = AccessConfig.query.get(1)
        if not config:
            config = AccessConfig(
                id=1,
                mfa_policy='Role Based',
                allowed_methods=json.dumps(['app', 'sms'])
            )
            db.session.add(config)
            
            # Seed Users
            users = [
                AccessUser(name='John Doe', email='john.doe@company.com', role='Admin', mfa_status='Enforced', mfa_method='App Auth', initials='JD', color_class='bg-purple-100 text-purple-600'),
                AccessUser(name='Alice Smith', email='alice.smith@company.com', role='Editor', mfa_status='Enabled', mfa_method='SMS', initials='AS', color_class='bg-blue-100 text-blue-600'),
                AccessUser(name='Robert Johnson', email='robert.j@company.com', role='Viewer', mfa_status='Disabled', mfa_method='-', initials='RJ', color_class='bg-slate-100 text-slate-600')
            ]
            db.session.add_all(users)

            # Seed Logs
            logs = [
                AccessLog(action='MFA Enabled: Alice S.', details='Setup SMS authentication.', icon_color='bg-slate-300'),
                AccessLog(action='Role Change: David Lee', details='Promoted to Editor by Admin User.', icon_color='bg-slate-300'),
                AccessLog(action='Policy Update', details='MFA now enforced for Admins.', icon_color='bg-emerald-400')
            ]
            db.session.add_all(logs)
            db.session.commit()

        users = AccessUser.query.all()
        logs = AccessLog.query.order_by(AccessLog.timestamp.desc()).limit(10).all()
        
        user_list = [{
            'id': u.id, 'name': u.name, 'email': u.email, 'role': u.role,
            'mfa_status': u.mfa_status, 'mfa_method': u.mfa_method,
            'initials': u.initials, 'color_class': u.color_class
        } for u in users]
        
        log_list = [{
            'action': l.action, 'details': l.details,
            'time_ago': 'Available', # Simplified for demo
            'icon_color': l.icon_color
        } for l in logs]
        
        stats = {
            'total_users': AccessUser.query.count(),
            'admins': AccessUser.query.filter_by(role='Admin').count(),
            'mfa_enrolled': AccessUser.query.filter(AccessUser.mfa_status != 'Disabled').count(),
            'pending_invites': 2 # hardcoded for demo
        }
        
        return {
            'config': config.to_dict(),
            'users': user_list,
            'logs': log_list,
            'stats': stats
        }

    @staticmethod
    def update_config(data):
        config = AccessConfig.query.get(1)
        if config:
            if 'mfa_policy' in data:
                config.mfa_policy = data['mfa_policy']
            if 'allowed_methods' in data:
                config.allowed_methods = json.dumps(data['allowed_methods'])
            db.session.commit()
        return config.to_dict()
