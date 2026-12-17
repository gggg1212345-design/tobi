$ErrorActionPreference = "Stop"

Write-Host "=== DARKNESS LIVE — Compilacao Windows (.exe) ==="
npm run build

New-Item -ItemType Directory -Force -Path "desktop/web-dist" | Out-Null
Copy-Item -Recurse -Force "dist/*" "desktop/web-dist/"

Push-Location desktop
npm install
npm run dist
Pop-Location

New-Item -ItemType Directory -Force -Path "public/releases" | Out-Null
Copy-Item -Force "desktop/dist-win/darkness-live-windows-setup.exe" "public/releases/darkness-live-windows-setup.exe"
Write-Host "Instalador EXE gerado em: public/releases/darkness-live-windows-setup.exe"
