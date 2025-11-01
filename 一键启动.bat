@echo off
:: 设置控制台编码为 UTF-8
chcp 65001 >nul

:: 设置窗口标题
title 中国象棋对战网站 - 启动中...

:: 设置颜色（绿色背景黑色文字改为黑色背景绿色文字）
color 0A

cls
echo.
echo     ╔════════════════════════════════════════╗
echo     ║     中国象棋对战网站 - 一键启动       ║
echo     ╚════════════════════════════════════════╝
echo.
echo     [√] 正在准备启动环境...
echo.

:: 检查 node_modules
if not exist "node_modules\" (
    echo     [!] 检测到首次运行，正在安装依赖...
    echo     [!] 这可能需要几分钟，请稍候...
    echo.
    call npm install
    if errorlevel 1 (
        color 0C
        echo.
        echo     [×] 依赖安装失败！
        echo     [!] 请检查网络连接或 Node.js 安装
        echo.
        pause
        exit /b 1
    )
    echo     [√] 依赖安装完成！
    echo.
)

:: 清理端口
echo     [√] 清理旧进程...
taskkill /F /IM node.exe >nul 2>nul
timeout /t 1 >nul

:: 启动服务
echo     [√] 启动开发服务器...
echo.
echo     ════════════════════════════════════════
echo       服务器启动中，请稍候...
echo       浏览器将自动打开
echo       保持此窗口打开
echo     ════════════════════════════════════════
echo.

:: 修改窗口标题
title 中国象棋对战网站 - 运行中 (按Ctrl+C停止)

:: 启动 Vite（会自动处理端口冲突）
npm run dev

:: 如果服务器停止
color 0E
echo.
echo     [!] 服务器已停止
pause

