@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if not errorlevel 1 (
  node scripts\serve-dist.mjs --open
  pause
  exit /b
)
where py >nul 2>nul
if not errorlevel 1 (
  start "Serveur LexAscend" py -m http.server 4173 --bind 127.0.0.1 --directory dist
  timeout /t 2 /nobreak >nul
  start "" http://127.0.0.1:4173/
  exit /b
)
where python >nul 2>nul
if not errorlevel 1 (
  start "Serveur LexAscend" python -m http.server 4173 --bind 127.0.0.1 --directory dist
  timeout /t 2 /nobreak >nul
  start "" http://127.0.0.1:4173/
  exit /b
)
echo Node.js ou Python 3 est necessaire pour lancer le site en local.
echo Voir README.md.
pause
