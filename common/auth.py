from functools import wraps
from flask import request, jsonify, g, make_response
from services.api_key_service import ApiKeyService
from services.rate_limiter import rate_limiter

def require_api_key(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # 1. Check Header (X-API-Key)
        api_key = request.headers.get('X-API-Key')
        if api_key:
            # Validate Key
            key_obj = ApiKeyService.validate_key(api_key)
            if not key_obj:
                return jsonify({'error': 'Invalid or Revoked API Key'}), 401
            g.api_key = key_obj
        elif request.headers.get('Authorization', '').startswith('Bearer '):
            # 2. Check Authorization Header (Bearer Token)
            token = request.headers.get('Authorization').split(' ')[1]
            from services.jwt_service import JwtService
            payload = JwtService.decode(token)
            
            if payload:
                from models.api_key import ApiKey
                from extensions import db
                key_obj = ApiKey.query.get(payload['sub'])
                
                if key_obj and key_obj.status == 'Active':
                    g.api_key = key_obj
                else:
                    return jsonify({'error': 'Invalid or Expired Token'}), 401
            else:
                return jsonify({'error': 'Invalid or Expired Token'}), 401
        else:
            return jsonify({'error': 'Unauthorized', 'message': 'Missing API Key or valid Bearer Token'}), 401
        
        # 3. Check Rate Limit
        allowed, remaining, reset_time, retry_after = rate_limiter.check_rate_limit(
            g.api_key.id,
            g.api_key.rate_limit,
            g.api_key.burst_limit
        )
        
        if not allowed:
            response = make_response(jsonify({
                'error': 'Rate limit exceeded',
                'message': f'Too many requests. Please retry after {retry_after} seconds.'
            }), 429)
            response.headers['X-RateLimit-Limit'] = str(g.api_key.rate_limit)
            response.headers['X-RateLimit-Remaining'] = '0'
            response.headers['X-RateLimit-Reset'] = str(reset_time)
            response.headers['Retry-After'] = str(retry_after)
            return response
        
        # 4. Execute endpoint
        response = make_response(f(*args, **kwargs))
        
        # 5. Add rate limit headers to successful response
        response.headers['X-RateLimit-Limit'] = str(g.api_key.rate_limit)
        response.headers['X-RateLimit-Remaining'] = str(remaining)
        response.headers['X-RateLimit-Reset'] = str(reset_time)
        
        return response
        
    return decorated_function

