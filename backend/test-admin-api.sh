#!/bin/bash

# 管理员API测试脚本

BASE_URL="http://localhost:3000/api"

# 颜色定义
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}===== 管理员API测试 =====${NC}\n"

# 1. 管理员登录
echo -e "${YELLOW}1. 管理员登录...${NC}"
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login/admin" \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}')

ADMIN_TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)

if [ -z "$ADMIN_TOKEN" ]; then
  echo -e "${RED}登录失败！${NC}"
  echo $LOGIN_RESPONSE
  exit 1
fi

echo -e "${GREEN}登录成功，获取到 Token${NC}\n"

# 2. 获取用户列表
echo -e "${YELLOW}2. 获取用户列表...${NC}"
curl -s -X GET "$BASE_URL/admin/users?page=1&limit=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.'
echo -e "\n"

# 3. 获取用户详情
echo -e "${YELLOW}3. 获取用户详情 (user1)...${NC}"
curl -s -X GET "$BASE_URL/admin/users/2" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.'
echo -e "\n"

# 4. 调整用户积分
echo -e "${YELLOW}4. 给 user2 增加 50 积分...${NC}"
curl -s -X PUT "$BASE_URL/admin/users/3/points" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"points":50,"reason":"管理员手动奖励"}' | jq '.'
echo -e "\n"

# 5. 获取用户统计
echo -e "${YELLOW}5. 获取用户统计...${NC}"
curl -s -X GET "$BASE_URL/admin/statistics/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.'
echo -e "\n"

# 6. 获取销售统计
echo -e "${YELLOW}6. 获取销售统计...${NC}"
curl -s -X GET "$BASE_URL/admin/statistics/sales" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.'
echo -e "\n"

# 7. 获取积分统计
echo -e "${YELLOW}7. 获取积分统计...${NC}"
curl -s -X GET "$BASE_URL/admin/statistics/points" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.'
echo -e "\n"

echo -e "${GREEN}===== 测试完成 =====${NC}"
