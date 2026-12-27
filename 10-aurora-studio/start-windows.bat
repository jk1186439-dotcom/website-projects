@echo off
chcp 65001 >nul
cd /d %~dp0
where node >nul 2>nul || (echo 请先安装 Node.js 22+ : https://nodejs.org & pause & exit /b)
if not exist node_modules npm install
node scripts\seed.js
echo 极光数字工作室启动中: http://localhost:3210
start http://localhost:3210
node server.js
pause
