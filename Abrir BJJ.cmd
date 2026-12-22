@echo off
rem Abre el Arbol tactico No-Gi con el reproductor de YouTube dentro de la app.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo No encuentro Node en esta PC. Abro la app sin el reproductor incrustado.
  start "" "BJJ-Arbol-Tactico.html"
  timeout /t 6 >nul
  exit /b
)
start "Arbol tactico No-Gi (deja esta ventana abierta)" /min node "scripts\servir.mjs"
