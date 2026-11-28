@echo off
title FiscAI - Download e avvio automatico
setlocal

echo ======================================================
echo   FiscAI - download e avvio automatico
echo ======================================================
echo.

where git >nul 2>nul
if errorlevel 1 (
  echo [ERRORE] Git non e' installato sul tuo PC.
  echo Scaricalo da https://git-scm.com/download/win , installalo, poi rilancia questo file.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo [ERRORE] Node.js non e' installato sul tuo PC.
  echo Scaricalo da https://nodejs.org ^(versione LTS^), installalo, poi rilancia questo file.
  pause
  exit /b 1
)

set CARTELLA=%USERPROFILE%\FiscAI

if exist "%CARTELLA%" (
  echo Cartella "%CARTELLA%" gia' presente: aggiorno con l'ultima versione...
  cd /d "%CARTELLA%"
  git pull
) else (
  echo Scarico FiscAI in "%CARTELLA%"...
  git clone https://github.com/sabal-devops/fiscai.git "%CARTELLA%"
  cd /d "%CARTELLA%"
)

echo.
echo Installo le dipendenze (solo la prima volta puo' richiedere qualche minuto)...
call npm install

echo.
echo Avvio FiscAI...
start "" "http://localhost:5180"
call npm run dev

pause
