@echo off
title Al-Quran Lokal (Arabisch & Deutsch)
cd /d "%~dp0"

if not exist "dist\index.html" (
  echo Erstelle lokale Offline-App...
  call npm run build
)

echo.
echo ============================================================
echo   Al-Quran Lokal (Arabisch & Deutsch) startet...
echo   Oeffne im Browser: http://localhost:4173
echo   Tipp: Klicke oben auf "App installieren", um die PWA
echo         als eigene Desktop-App zu installieren!
echo   Zum Beenden dieses Fenster einfach schliessen.
echo ============================================================
echo.

start "" "http://localhost:4173"
call npm run preview -- --host --port 4173
