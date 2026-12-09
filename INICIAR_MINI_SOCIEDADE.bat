@echo off
chcp 65001 >nul
title Mini Sociedade 3D v3.0 - Simulador de Cidade & Criador de Narrativas
cd /d "%~dp0"

echo ============================================================
echo    MINI SOCIEDADE 3D v3.0 - CRIADOR DE NARRATIVAS & 1.000 VIDAS
echo ============================================================
echo.

if not exist "libs" mkdir "libs"
if not exist "libs\three.min.js" (
    echo [1/2] Baixando motor 3D Three.js para cache local...
    curl -sL --connect-timeout 8 "https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js" -o "libs\three.min.js"
    if not exist "libs\three.min.js" (
        echo       Sem acesso ao cache local agora; o simulador usara CDN online.
    ) else (
        for %%A in ("libs\three.min.js") do (
            if %%~zA LSS 50000 del "libs\three.min.js" >nul 2>&1
        )
    )
)

echo [2/2] Iniciando servidor local...
echo.

where python >nul 2>&1
if %errorlevel%==0 (
    python server.py
    goto :end
)

where py >nul 2>&1
if %errorlevel%==0 (
    py server.py
    goto :end
)

where python3 >nul 2>&1
if %errorlevel%==0 (
    python3 server.py
    goto :end
)

echo [AVISO] Python nao encontrado no PATH. Abrindo direto no navegador...
start "" "index.html"
pause

:end
