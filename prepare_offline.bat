@echo off
title Preparar DolcePolaris Offline
echo ========================================================
echo Descargando e instalando componentes para modo Offline...
echo Esto requiere conexion a internet (Se hace UNA SOLA VEZ)
echo ========================================================

IF NOT EXIST "node" (
    echo [1/3] Descargando Node.js Portable (Windows x64)...
    powershell -Command "Invoke-WebRequest -Uri 'https://nodejs.org/dist/v20.11.1/node-v20.11.1-win-x64.zip' -OutFile 'node.zip'"
    
    echo [2/3] Extrayendo Node.js...
    powershell -Command "Expand-Archive -Path 'node.zip' -DestinationPath '.' -Force"
    ren "node-v20.11.1-win-x64" "node"
    del "node.zip"
) ELSE (
    echo [1/3] Node.js ya esta descargado. Omitiendo...
)

echo [3/3] Instalando dependencias de Node (node_modules)...
set PATH=%CD%\node;%PATH%
call npm install

echo.
echo ========================================================
echo Todo listo! Ahora puedes mover esta carpeta a la PC sin
echo internet y usar 'install.bat' y 'start.bat' normalmente.
echo ========================================================
pause
