@echo off
chcp 65001 >nul
title Projeto Thor
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta o Node.js. Instale a versão LTS em https://nodejs.org e abra este arquivo de novo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Primeira vez: baixando as peças do app. Leva um ou dois minutos.
  call npm ci
  if errorlevel 1 ( pause & exit /b 1 )
)
if not exist dist\index.html (
  echo Montando o app.
  call npm run build
  if errorlevel 1 ( pause & exit /b 1 )
)
echo.
echo Projeto Thor aberto em http://localhost:4173
echo Deixe esta janela aberta enquanto usa no PC. Para parar, feche a janela.
echo.
call npm run preview -- --open
pause
