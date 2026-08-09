$ErrorActionPreference = 'Stop'

$email = "test$((Get-Date).Ticks)@example.com"
$password = "password123"

# Register
$body = @{ email = $email; password = $password } | ConvertTo-Json
$regResp = Invoke-WebRequest -Uri 'http://localhost:8082/api/auth/signup' -Method POST -Body $body -ContentType 'application/json'
Write-Host "Register status: $($regResp.StatusCode)"

# Login
$loginResp = Invoke-WebRequest -Uri 'http://localhost:8082/api/auth/login' -Method POST -Body $body -ContentType 'application/json'
$token = (ConvertFrom-Json $loginResp.Content).token
Write-Host "Login token received: $token"

# Create Scan
$scanBody = @{ url = 'https://google.com'; active = $false } | ConvertTo-Json
$createResp = Invoke-WebRequest -Uri 'http://localhost:8082/api/scans' -Method POST -Body $scanBody -ContentType 'application/json' -Headers @{ Authorization = "Bearer $token" }
$scanId = (ConvertFrom-Json $createResp.Content).id
Write-Host "Scan Created: $scanId"

# Get Scan (This is the one that might fail with 403)
try {
    $getResp = Invoke-WebRequest -Uri "http://localhost:8082/api/scans/$scanId" -Method GET -Headers @{ Authorization = "Bearer $token" }
    Write-Host "Get Scan Success!"
} catch {
    Write-Host "Get Scan Failed: $($_.Exception.Response.StatusCode.value__)"
}

