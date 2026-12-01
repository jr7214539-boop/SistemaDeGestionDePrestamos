@echo off
setlocal
cd /d "%~dp0"
title Sistema de Gestion de Prestamos (SGP)
color 0b
echo ==========================================================
echo       SISTEMA DE GESTION DE PRESTAMOS (SGP) - INICIO
echo ==========================================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo No se encuentra Node.js. Instale Node.js y vuelva a iniciar.
  goto :error
)
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo No se encuentra npm. Revise la instalacion de Node.js.
  goto :error
)
set NODE_USE_SYSTEM_CA=1
if not exist "node_modules\express\package.json" (
  echo Instalando las dependencias del proyecto...
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 goto :error
)
if not exist ".env.local" (
  echo Falta configurar PostgreSQL en .env.local.
  echo Consulte la seccion Puesta en Marcha del README.md.
  echo No se ha abierto el navegador porque el servidor aun no esta listo.
  goto :error
)
powershell.exe -NoProfile -Command "try { $response=Invoke-WebRequest -Uri 'http://localhost:3001' -UseBasicParsing -TimeoutSec 2; if($response.StatusCode -eq 200){exit 0} } catch {}; exit 1"
if not errorlevel 1 (
  echo El sistema ya esta funcionando. Abriendo la pagina...
  start "" http://localhost:3001
  exit /b 0
)
echo Comprobando la conexion con PostgreSQL...
node --input-type=module -e "import {pool} from './src/server/db/database.js'; try { await pool.query('SELECT 1'); console.log('Conexion PostgreSQL correcta.'); } catch(error) { console.error('No se pudo conectar a PostgreSQL: ' + error.message); console.error('Revise los datos de .env.local.'); process.exitCode=1; } finally { await pool.end(); }"
if errorlevel 1 goto :error
echo Compilando la pagina web...
call npm.cmd run build
if errorlevel 1 goto :error
echo.
echo Iniciando servidor en http://localhost:3001 ...
echo Cierre esta ventana o presione Ctrl+C para detenerlo.
start "" /b powershell.exe -NoProfile -WindowStyle Hidden -Command "$ready=$false; for($attempt=0; $attempt -lt 60; $attempt++){ try { $response=Invoke-WebRequest -Uri 'http://localhost:3001' -UseBasicParsing -TimeoutSec 1; if($response.StatusCode -eq 200){$ready=$true; break} } catch {}; Start-Sleep -Seconds 1 }; if($ready){Start-Process 'http://localhost:3001'}"
node src/server/index.js
if errorlevel 1 goto :error
exit /b 0
:error
echo.
echo El sistema no pudo iniciarse. Revise el error mostrado arriba.
pause
exit /b 1