@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 scripts/update-watch.py
  goto resultat
)
where python >nul 2>nul
if not errorlevel 1 (
  python scripts/update-watch.py
  goto resultat
)
echo Python 3 est necessaire pour collecter les flux de veille.
echo Vous pouvez toujours utiliser la copie incluse dans le ZIP.
pause
exit /b 1
:resultat
if errorlevel 1 (
  echo La collecte a rencontre une erreur. Consultez les messages ci-dessus.
) else (
  echo Collecte terminee. Rechargez la veille dans LexAscend.
)
pause
