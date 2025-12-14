import requests
import time

print("--- JWT Auth Flow Verification ---")

BASE_URL = "http://localhost:5000/api/v1"
API_KEY = "sk_live_billing_123"

# 1. Get Token
print("\n1. Requesting Token...")
try:
    resp = requests.post(f"{BASE_URL}/auth/token", json={'api_key': API_KEY})
    if resp.status_code == 200:
        data = resp.json()
        token = data.get('access_token')
        print(f"   Success! Token: {token[:20]}...")
    else:
        print(f"   Failed! Code={resp.status_code} Msg={resp.text}")
        exit(1)
except Exception as e:
    print(f"   Error: {e}")
    exit(1)

# 2. Use Token
print("\n2. executing Rule with Bearer Token...")
try:
    headers = {"Authorization": f"Bearer {token}"}
    payload = {"context": {"customer_tier": "GOLD", "cart_total": 200}}
    resp = requests.post(f"{BASE_URL}/rules/5/execute", json=payload, headers=headers)
    print(f"   Code={resp.status_code}")
    if resp.status_code == 200:
        print("   Success! Result:", resp.json().get('result'))
    else:
        print("   Failed! Msg:", resp.text)

except Exception as e:
    print(f"   Error: {e}")

# 3. Use Invalid Token
print("\n3. Testing Invalid Bearer Token...")
try:
    headers = {"Authorization": "Bearer invalid.token.here"}
    resp = requests.post(f"{BASE_URL}/rules/5/execute", json=payload, headers=headers)
    print(f"   Code={resp.status_code} (Expected 401)")
except Exception as e:
    print(f"   Error: {e}")
