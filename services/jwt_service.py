import hmac
import hashlib
import base64
import json
import time
from flask import current_app

class JwtService:
    @staticmethod
    def _base64url_encode(input_bytes):
        """Helper to base64url encode without padding."""
        return base64.urlsafe_b64encode(input_bytes).decode('utf-8').rstrip('=')

    @staticmethod
    def _base64url_decode(input_str):
        """Helper to base64url decode with padding added back."""
        rem = len(input_str) % 4
        if rem > 0:
            input_str += '=' * (4 - rem)
        return base64.urlsafe_b64decode(input_str)

    @staticmethod
    def encode(payload, expires_in=3600):
        """Generates a HS256 JWT token."""
        secret = current_app.config.get('SECRET_KEY', 'default_secret')
        
        # Header
        header = {
            "alg": "HS256",
            "typ": "JWT"
        }
        
        # Update Payload with Expiry
        payload = payload.copy()
        payload['exp'] = int(time.time()) + expires_in
        payload['iat'] = int(time.time())
        
        # Encode
        header_enc = JwtService._base64url_encode(json.dumps(header).encode('utf-8'))
        payload_enc = JwtService._base64url_encode(json.dumps(payload).encode('utf-8'))
        
        # Sign
        msg = f"{header_enc}.{payload_enc}"
        signature = hmac.new(
            key=secret.encode('utf-8'),
            msg=msg.encode('utf-8'),
            digestmod=hashlib.sha256
        ).digest()
        
        sig_enc = JwtService._base64url_encode(signature)
        
        return f"{msg}.{sig_enc}"

    @staticmethod
    def decode(token):
        """Decodes and validates a HS256 JWT token. Returns payload or None."""
        try:
            secret = current_app.config.get('SECRET_KEY', 'default_secret')
            
            parts = token.split('.')
            if len(parts) != 3:
                return None
                
            header_enc, payload_enc, sig_enc = parts
            
            # Verify Signature
            msg = f"{header_enc}.{payload_enc}"
            expected_sig = hmac.new(
                key=secret.encode('utf-8'),
                msg=msg.encode('utf-8'),
                digestmod=hashlib.sha256
            ).digest()
            
            expected_sig_url = JwtService._base64url_encode(expected_sig)
            
            # Constant time comparison to prevent timing attacks
            if not hmac.compare_digest(sig_enc, expected_sig_url):
                return None
                
            # Decode Payload
            payload_json = JwtService._base64url_decode(payload_enc).decode('utf-8')
            payload = json.loads(payload_json)
            
            # Check Expiry
            if 'exp' in payload and payload['exp'] < time.time():
                return None
                
            return payload
            
        except Exception as e:
            # In prod, log this error
            return None
