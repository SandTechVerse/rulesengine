from flask import Blueprint, request, jsonify
from services.jwt_service import JwtService
from services.api_key_service import ApiKeyService

auth_bp = Blueprint('auth_v1', __name__)

@auth_bp.route('/token', methods=['POST'])
def get_token():
    try:
        data = request.json
        
        if not data:
            return jsonify({'error': 'Invalid JSON body'}), 400
            
        api_key_secret = data.get('api_key')
        
        if not api_key_secret:
            return jsonify({'error': 'Missing api_key field'}), 400
            
        # Validate API Key
        key_obj = ApiKeyService.validate_key(api_key_secret)
        
        if not key_obj:
            return jsonify({'error': 'Invalid API Key'}), 401
            
        # Generate Access Token (short-lived: 15 minutes)
        access_payload = {
            'sub': key_obj.id,
            'name': key_obj.name,
            'role': key_obj.role,
            'type': 'access'
        }
        access_expires_in = 900  # 15 minutes
        access_token = JwtService.encode(access_payload, expires_in=access_expires_in)
        
        # Generate Refresh Token (long-lived: 7 days)
        from models.refresh_token import RefreshToken
        from extensions import db
        from datetime import datetime, timedelta
        
        refresh_token_str = RefreshToken.generate_token()
        refresh_expires_at = datetime.utcnow() + timedelta(days=7)
        
        refresh_token = RefreshToken(
            token=refresh_token_str,
            api_key_id=key_obj.id,
            expires_at=refresh_expires_at
        )
        db.session.add(refresh_token)
        db.session.commit()
        
        return jsonify({
            'access_token': access_token,
            'refresh_token': refresh_token_str,
            'token_type': 'Bearer',
            'expires_in': access_expires_in,
            'refresh_expires_in': 604800  # 7 days in seconds
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/refresh', methods=['POST'])
def refresh_token():
    """Exchange refresh token for new access token"""
    try:
        data = request.json
        if not data or 'refresh_token' not in data:
            return jsonify({'error': 'Missing refresh_token field'}), 400
        
        refresh_token_str = data['refresh_token']
        
        from models.refresh_token import RefreshToken
        from models.api_key import ApiKey
        
        # Find and validate refresh token
        refresh_token = RefreshToken.query.filter_by(token=refresh_token_str).first()
        
        if not refresh_token or not refresh_token.is_valid():
            return jsonify({'error': 'Invalid or expired refresh token'}), 401
        
        # Get associated API key
        key_obj = ApiKey.query.get(refresh_token.api_key_id)
        if not key_obj or key_obj.status != 'Active':
            return jsonify({'error': 'Associated API key is invalid'}), 401
        
        # Generate new access token
        access_payload = {
            'sub': key_obj.id,
            'name': key_obj.name,
            'role': key_obj.role,
            'type': 'access'
        }
        access_expires_in = 900  # 15 minutes
        access_token = JwtService.encode(access_payload, expires_in=access_expires_in)
        
        return jsonify({
            'access_token': access_token,
            'token_type': 'Bearer',
            'expires_in': access_expires_in
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

