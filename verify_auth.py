import requests

print("--- API Auth Verification ---")

URL = "http://localhost:5000/api/v1/rules/5/execute"

# 1. Test No Auth (Expect 401)
try:
    resp = requests.post(URL, json={})
    print(f"1. No Auth: Code={resp.status_code}")
except Exception as e:
    print(f"1. No Auth: Failed ({str(e)})")

# 2. Test Invalid Auth (Expect 401)
try:
    resp = requests.post(URL, json={}, headers={"X-API-Key": "invalid-key"})
    print(f"2. Invalid Key: Code={resp.status_code}")
except Exception as e:
    print(f"2. Invalid Key: Failed ({str(e)})")

# 3. Test Valid Auth (Expect 200)
# Note: We need a valid key. For this test we assume 'pk_live_...9f2A' / 'sk_live_billing_123' exists from seeding.
# Wait, validation normally checks secret_key in header? 
# Usually X-API-Key carries the secret key (or public key if signature based). 
# The service code does: key = ApiKey.query.filter_by(secret_key=secret_key).first()
# So we must use the SECRET key.
VALID_KEY = "sk_live_billing_123" 

try:
    headers = {"X-API-Key": VALID_KEY}
    payload = {"context": {"customer_tier": "GOLD", "cart_total": 200}}
    resp = requests.post(URL, json=payload, headers=headers)
    print(f"3. Valid Key: Code={resp.status_code}")
    if resp.status_code == 200:
        print("   Success! Response:", resp.json())
    else:
        print("   Failed! Msg:", resp.text)
except Exception as e:
    print(f"3. Valid Key: Failed ({str(e)})")
