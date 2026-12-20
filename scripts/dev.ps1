param(
    [ValidateSet("h2", "postgres")]
    [string]$DbProfile = "h2"
)

Write-Host "Démarrage de MonCabinet (profil backend: $DbProfile)..." -ForegroundColor Cyan

$root = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"

$backendArgs = if ($DbProfile -eq "h2") {
    ".\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=h2"
} else {
    ".\mvnw.cmd spring-boot:run"
}

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendDir'; $backendArgs"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendDir'; npm run dev"

Write-Host "Backend API : http://localhost:8081 (profil h2) ou 8080 (postgres) — Swagger UI : /swagger-ui.html" -ForegroundColor Green
Write-Host "Frontend PWA : http://localhost:5173" -ForegroundColor Green
