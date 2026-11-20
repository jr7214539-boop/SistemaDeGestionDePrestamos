@echo off
title Sistema de Gestion de Prestamos (SGP)
color 0b
echo ==========================================================
echo       SISTEMA DE GESTION DE PRESTAMOS (SGP) - INICIO      
echo ==========================================================
echo.
echo [1/2] Abriendo el sistema en su navegador predeterminado...
start http://localhost:3001
echo.
echo [2/2] Iniciando servidor Node.js en http://localhost:3001 ...
echo.
echo ----------------------------------------------------------
echo                  CREDENCIALES DE ACCESO                   
echo ----------------------------------------------------------
echo   * Administrador:  admin   /  admin123   (Control Total)
echo   * Oficial:        oficial /  oficial123 (Creditos)
echo   * Cajero:         cajero  /  cajero123  (Cobranzas)
echo ----------------------------------------------------------
echo.
echo Para detener el sistema, cierre esta ventana o presione Ctrl + C.
echo.
node src/server/index.js
pause
