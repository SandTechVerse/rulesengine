import time

print("--- Rate Limiting Test ---")
print("Note: This test requires the server to be running")
print("Testing with PowerShell Invoke-RestMethod...\n")

# PowerShell script to test rate limiting
powershell_script = '''
# Get a JWT token first
$tokenResp = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/auth/token" -Method Post -ContentType "application/json" -Body '{"api_key": "sk_live_billing_123"}'
$token = $tokenResp.access_token
Write-Host "Token obtained: $($token.Substring(0,30))..."

# Make rapid requests to test rate limiting
Write-Host "`nMaking 10 rapid requests..."
for ($i=1; $i -le 10; $i++) {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:5000/api/v1/rules/5/execute" `
            -Method Post `
            -ContentType "application/json" `
            -Headers @{"Authorization"="Bearer $token"} `
            -Body '{"customer_tier": {"code": "GOLD"}, "cart_total": 200}' `
            -UseBasicParsing
        
        $limit = $response.Headers['X-RateLimit-Limit']
        $remaining = $response.Headers['X-RateLimit-Remaining']
        $reset = $response.Headers['X-RateLimit-Reset']
        
        Write-Host "Request $i : Status=$($response.StatusCode) | Limit=$limit | Remaining=$remaining | Reset=$reset"
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        $retryAfter = $_.Exception.Response.Headers['Retry-After']
        Write-Host "Request $i : Status=$statusCode (Rate Limited) | Retry-After=$retryAfter seconds" -ForegroundColor Yellow
    }
    Start-Sleep -Milliseconds 100
}
'''

print("PowerShell test script:")
print("=" * 60)
print(powershell_script)
print("=" * 60)
print("\nTo run this test, copy the PowerShell script above and run it in PowerShell.")
