from flask import Flask
from services.jwt_service import JwtService
import json

app = Flask(__name__)
app.config['SECRET_KEY'] = 'testing_secret'

with app.app_context():
    print("--- Testing JWT Service ---")
    
    payload = {'user_id': 123, 'role': 'admin'}
    print(f"Payload: {payload}")
    
    try:
        token = JwtService.encode(payload)
        print(f"Encoded Token: {token}")
    except Exception as e:
        print(f"Encode Error: {e}")
        import traceback
        traceback.print_exc()
        exit(1)
        
    try:
        decoded = JwtService.decode(token)
        print(f"Decoded: {decoded}")
        if decoded['user_id'] == 123:
            print("SUCCESS: Decode matched")
        else:
            print("FAILURE: Decode mismatch")
    except Exception as e:
        print(f"Decode Error: {e}")
        import traceback
        traceback.print_exc()
