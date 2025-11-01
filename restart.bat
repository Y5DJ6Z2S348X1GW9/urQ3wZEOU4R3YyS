@echo off
chcp 65001 >nul
echo ========================================
echo    中国象棋对战 - 快速重启
echo ========================================

:: 强制关闭所有 node 进程
echo [1/2] 正在停止所有服务...
taskkill /F /IM node.exe >nul 2>nul
timeout /t 1 >nul
echo [✓] 已停止

:: 启动新服务
echo [2/2] 正在启动新服务...
call start.bat

