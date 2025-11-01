@echo off
chcp 65001 >nul
echo ========================================
echo    停止中国象棋对战网站
echo ========================================

taskkill /F /IM node.exe >nul 2>nul

if %errorlevel% equ 0 (
    echo [✓] 已停止所有服务
) else (
    echo [提示] 没有运行中的服务
)

pause

