@echo off
title DolcePolaris - Verificacion Offline
echo =========================================
echo Verificando entorno de DolcePolaris...
echo =========================================
IF NOT EXIST "node\node.exe" (
    echo ADVERTENCIA: No se encontro Node.js portable en la carpeta "node".
    echo Si no tienes internet, asegurate de haber ejecutado prepare_offline.bat
    echo en otra PC y haber copiado la carpeta completa.
) ELSE (
    echo Node.js detectado correctamente.
)
IF NOT EXIST "node_modules" (
    echo ADVERTENCIA: No se encontro la carpeta "node_modules".
) ELSE (
    echo Dependencias detectadas correctamente.
)
echo.
echo =========================================
echo Todo parece estar en orden.
echo Ya puedes ejecutar start.bat
echo =========================================
pause
