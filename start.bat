@echo off
REM 企业内部福利商城 - Windows启动脚本
REM 用于启动前端和后端开发服务器

setlocal

REM 项目目录
set PROJECT_DIR=%~dp0
set BACKEND_DIR=%PROJECT_DIR%backend
set FRONTEND_DIR=%PROJECT_DIR%frontend

echo ========================================
echo   企业内部福利商城 - 开发环境启动
echo ========================================
echo.

REM 检查并安装依赖
echo 检查依赖...
if not exist "%BACKEND_DIR%\node_modules" (
    echo 后端依赖未安装，正在安装...
    cd /d "%BACKEND_DIR%"
    call npm install
)

if not exist "%FRONTEND_DIR%\node_modules" (
    echo 前端依赖未安装，正在安装...
    cd /d "%FRONTEND_DIR%"
    call npm install
)

echo 依赖检查完成！
echo.

REM 初始化数据库
echo 检查数据库...
if not exist "%BACKEND_DIR%\database\mall.db" (
    echo 数据库不存在，正在初始化...
    cd /d "%BACKEND_DIR%"
    call npm run init-db
    echo 数据库初始化完成！
) else (
    echo 数据库已存在
)
echo.

REM 启动服务
echo ========================================
echo 正在启动服务...
echo ========================================
echo.

echo 启动后端服务...
cd /d "%BACKEND_DIR%"
start "Internal Mall Backend" cmd /k "npm run dev"

echo 后端服务已启动
echo 后端地址: http://localhost:3000
echo.

timeout /t 2 /nobreak >nul

echo 启动前端服务...
cd /d "%FRONTEND_DIR%"
start "Internal Mall Frontend" cmd /k "npm run dev"

echo 前端服务已启动
echo 前端地址: http://localhost:5173
echo.

echo ========================================
echo 所有服务已启动！
echo ========================================
echo.
echo 前端地址: http://localhost:5173
echo 后端地址: http://localhost:3000
echo.
echo 测试账号:
echo   用户1: user1 / password1 (积分: 100)
echo   用户2: user2 / password2 (积分: 200)
echo   用户3: user3 / password3 (积分: 150)
echo   管理员: admin / admin123
echo.
echo 关闭窗口即可停止服务
echo.

pause
