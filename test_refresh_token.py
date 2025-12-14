print("=== Refresh Token Flow Test ===")
print("\nPowerShell Test Script:")
print("=" * 70)

script = '''
# Step 1: Get initial tokens
Write-Host "Step 1: Getting initial tokens..." -ForegroundColor Cyan
$tokenResp = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/auth/token" `
    -Method Post -ContentType "application/json" `
    -Body '{"api_key": "sk_live_billing_123"}'

$accessToken = $tokenResp.access_token
$refreshToken = $tokenResp.refresh_token

Write-Host "Access Token (first 40 chars): $($accessToken.Substring(0,40))..."
Write-Host "Refresh Token (first 40 chars): $($refreshToken.Substring(0,40))..."
Write-Host "Access expires in: $($tokenResp.expires_in) seconds (15 min)"
Write-Host "Refresh expires in: $($tokenResp.refresh_expires_in) seconds (7 days)"

# Step 2: Use access token
Write-Host "`nStep 2: Using access token..." -ForegroundColor Cyan
try {
    $execResp = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/rules/5/execute" `
        -Method Post -ContentType "application/json" `
        -Headers @{"Authorization"="Bearer $accessToken"} `
        -Body '{"customer_tier": {"code": "GOLD"}, "cart_total": 200}'
    Write-Host "Success! Rule executed with access token" -ForegroundColor Green
} catch {
    Write-Host "Failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Step 3: Refresh the access token
Write-Host "`nStep 3: Refreshing access token..." -ForegroundColor Cyan
$refreshResp = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/auth/refresh" `
    -Method Post -ContentType "application/json" `
    -Body "{`"refresh_token`": `"$refreshToken`"}"

$newAccessToken = $refreshResp.access_token
Write-Host "New Access Token (first 40 chars): $($newAccessToken.Substring(0,40))..."
Write-Host "New token expires in: $($refreshResp.expires_in) seconds"

# Step 4: Use new access token
Write-Host "`nStep 4: Using new access token..." -ForegroundColor Cyan
try {
    $execResp2 = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/rules/5/execute" `
        -Method Post -ContentType "application/json" `
        -Headers @{"Authorization"="Bearer $newAccessToken"} `
        -Body '{"customer_tier": {"code": "GOLD"}, "cart_total": 200}'
    Write-Host "Success! Rule executed with refreshed access token" -ForegroundColor Green
} catch {
    Write-Host "Failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`nTest Complete!" -ForegroundColor Cyan
'''

print(script)
print("=" * 70)
print("\nCopy and run this script in PowerShell to test the refresh token flow.")
