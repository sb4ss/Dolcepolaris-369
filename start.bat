@echo off
title DolcePolaris - Servidor
echo =========================================
echo Iniciando Sistema DolcePolaris...
echo =========================================
start http://localhost:3000

IF EXIST "node\node.exe" (
    set PATH=%CD%\node;%PATH%
)

node app.js
pause
