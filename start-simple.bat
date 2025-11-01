@echo off
chcp 65001 >nul
title 中国象棋对战网站

:: 快速启动（自动处理端口）
echo 正在启动...

:: 杀掉旧进程
taskkill /F /IM node.exe /FI "WINDOWTITLE eq *vite*" >nul 2>nul

:: 启动服务器（Vite 会自动选择可用端口）
npm run dev

pause

