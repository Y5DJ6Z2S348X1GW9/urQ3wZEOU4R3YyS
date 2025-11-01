@echo off
chcp 65001 >nul
echo ========================================
echo    中国象棋对战网站 - 智能启动器
echo ========================================
echo.

:: 设置初始端口
set PORT=3000
set MAX_PORT=3020

:: 检查 Node.js 是否安装
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js！
    echo 请先安装 Node.js: https://nodejs.org/
    pause
    exit /b 1
)

echo [1/4] 检查依赖...
if not exist "node_modules\" (
    echo [提示] 未找到依赖，正在安装...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖安装失败！
        pause
        exit /b 1
    )
) else (
    echo [✓] 依赖已安装
)

echo.
echo [2/4] 清理旧进程...

:: 杀掉所有 node 进程中的 vite
for /f "tokens=2" %%i in ('tasklist ^| findstr /i "node.exe"') do (
    netstat -ano | findstr ":300" | findstr "%%i" >nul 2>nul
    if not errorlevel 1 (
        echo [提示] 正在关闭端口占用的进程 %%i...
        taskkill /F /PID %%i >nul 2>nul
    )
)

echo [✓] 清理完成
echo.

:FIND_PORT
echo [3/4] 检查端口 %PORT%...

:: 检查端口是否被占用
netstat -ano | findstr ":%PORT% " >nul 2>nul
if %errorlevel% equ 0 (
    echo [提示] 端口 %PORT% 已被占用
    
    :: 尝试下一个端口
    set /a PORT+=1
    
    :: 检查是否超过最大端口
    if %PORT% gtr %MAX_PORT% (
        echo [错误] 无法找到可用端口 ^(尝试了 3000-%MAX_PORT%^)
        echo 请手动关闭占用端口的程序
        pause
        exit /b 1
    )
    
    goto FIND_PORT
)

echo [✓] 端口 %PORT% 可用
echo.

echo [4/4] 启动开发服务器...
echo.
echo ========================================
echo    服务器启动中...
echo    端口: %PORT%
echo    访问: http://localhost:%PORT%
echo ========================================
echo.
echo [提示] 按 Ctrl+C 可停止服务器
echo.

:: 设置端口并启动
set VITE_PORT=%PORT%
start /B npm run dev -- --port %PORT% --host

:: 等待几秒确保服务器启动
timeout /t 3 >nul

:: 自动打开浏览器
start http://localhost:%PORT%

echo.
echo [✓] 服务器已启动！
echo [✓] 浏览器已打开！
echo.
echo 保持此窗口打开以维持服务器运行...
echo.

:: 保持窗口打开
pause

