@echo off
title SEGUROSFLY TV - Servidor Master Broadcast
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] No se detecto Node.js en este equipo Windows.
    echo Descarga e instala Node.js LTS desde: https://nodejs.org
    pause
    exit /b 1
)

if not exist "dist\server.cjs" (
    echo [ERROR] No se encontro dist\server.cjs en esta carpeta.
    echo Ejecuta npm run build o descomprime el paquete completo.
    pause
    exit /b 1
)

set NODE_ENV=production
if "%PORT%"=="" set PORT=3000

echo ========================================================
echo   SEGUROSFLY TV - INICIANDO SERVIDOR AUTONOMO 24/7
echo   URL Local: http://localhost:%PORT%
echo   Logs en archivo: logs\segurosfly-tv.log
echo ========================================================
start "" "http://localhost:%PORT%"
node dist\server.cjs
pause
