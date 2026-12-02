$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

function Invoke-CheckedCommand {
    param([string]$Command, [string[]]$Arguments)
    Write-Host "`n> $Command $($Arguments -join ' ')" -ForegroundColor Cyan
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Command failed with exit code ${LASTEXITCODE}: $Command $($Arguments -join ' ')"
    }
}

$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"

if (-not (Test-Path (Join-Path $backend ".env"))) {
    Copy-Item (Join-Path $backend ".env.example") (Join-Path $backend ".env")
    Write-Warning "Created backend/.env. Configure PostgreSQL and JWT_SECRET, then rerun this script."
    exit 1
}

if (-not (Test-Path (Join-Path $backend ".env.test"))) {
    Copy-Item (Join-Path $backend ".env.test.example") (Join-Path $backend ".env.test")
    Write-Warning "Created backend/.env.test. Set DATABASE_URL to a dedicated test database, apply migrations to that test database, then rerun."
    exit 1
}

Push-Location $backend
try {
    Invoke-CheckedCommand "npm" @("ci")
    Invoke-CheckedCommand "npx" @("prisma", "generate")
    Invoke-CheckedCommand "npm" @("test")
}
finally { Pop-Location }

Push-Location $frontend
try {
    Invoke-CheckedCommand "npm" @("ci")
    Invoke-CheckedCommand "npm" @("run", "lint")
    Invoke-CheckedCommand "npm" @("run", "build")
}
finally { Pop-Location }

Write-Host "`nDay 1–3 verification commands completed successfully." -ForegroundColor Green
