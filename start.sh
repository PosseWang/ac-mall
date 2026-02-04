#!/bin/bash

# 企业内部福利商城 - 启动脚本
# 用于启动前端和后端开发服务器

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 项目目录
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  企业内部福利商城 - 开发环境启动${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 检查依赖是否安装
check_dependencies() {
    echo -e "${YELLOW}检查依赖...${NC}"

    if [ ! -d "$BACKEND_DIR/node_modules" ]; then
        echo -e "${RED}后端依赖未安装，正在安装...${NC}"
        cd "$BACKEND_DIR" && npm install
    fi

    if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
        echo -e "${RED}前端依赖未安装，正在安装...${NC}"
        cd "$FRONTEND_DIR" && npm install
    fi

    echo -e "${GREEN}依赖检查完成！${NC}"
    echo ""
}

# 初始化数据库
init_database() {
    echo -e "${YELLOW}检查数据库...${NC}"

    if [ ! -f "$BACKEND_DIR/database/mall.db" ]; then
        echo -e "${RED}数据库不存在，正在初始化...${NC}"
        cd "$BACKEND_DIR" && npm run init-db
        echo -e "${GREEN}数据库初始化完成！${NC}"
    else
        echo -e "${GREEN}数据库已存在${NC}"
    fi
    echo ""
}

# 启动后端服务
start_backend() {
    echo -e "${YELLOW}启动后端服务...${NC}"
    cd "$BACKEND_DIR"
    npm run dev &
    BACKEND_PID=$!
    echo -e "${GREEN}后端服务已启动 (PID: $BACKEND_PID)${NC}"
    echo -e "${GREEN}后端地址: ${BLUE}http://localhost:3000${NC}"
    echo ""
}

# 启动前端服务
start_frontend() {
    echo -e "${YELLOW}启动前端服务...${NC}"
    cd "$FRONTEND_DIR"
    npm run dev &
    FRONTEND_PID=$!
    echo -e "${GREEN}前端服务已启动 (PID: $FRONTEND_PID)${NC}"
    echo -e "${GREEN}前端地址: ${BLUE}http://localhost:5173${NC}"
    echo ""
}

# 主函数
main() {
    # 检查并安装依赖
    check_dependencies

    # 初始化数据库
    init_database

    echo -e "${BLUE}========================================${NC}"
    echo -e "${YELLOW}正在启动服务...${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo ""

    # 启动后端和前端
    start_backend
    start_frontend

    echo -e "${BLUE}========================================${NC}"
    echo -e "${GREEN}所有服务已启动！${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo ""
    echo -e "${GREEN}前端地址: ${BLUE}http://localhost:5173${NC}"
    echo -e "${GREEN}后端地址: ${BLUE}http://localhost:3000${NC}"
    echo ""
    echo -e "${YELLOW}测试账号:${NC}"
    echo -e "  用户1: ${BLUE}user1 / password1${NC} (积分: 100)"
    echo -e "  用户2: ${BLUE}user2 / password2${NC} (积分: 200)"
    echo -e "  用户3: ${BLUE}user3 / password3${NC} (积分: 150)"
    echo -e "  管理员: ${BLUE}admin / admin123${NC}"
    echo ""
    echo -e "${YELLOW}按 Ctrl+C 停止所有服务${NC}"
    echo ""

    # 等待用户中断
    trap "echo -e '${RED}正在停止所有服务...${NC}'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT

    # 持续运行
    wait
}

# 执行主函数
main
