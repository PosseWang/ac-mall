#!/bin/bash

# 企业内部福利商城 - 订单 API 测试脚本
# 使用 curl 进行订单 API 测试

BASE_URL="http://localhost:3000/api"
USER_TOKEN=""
ADMIN_TOKEN=""

# 颜色输出
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}订单 API 测试${NC}"
echo -e "${BLUE}========================================${NC}\n"

# 测试函数
test_api() {
    local name=$1
    local method=$2
    local url=$3
    local data=$4

    echo -e "${YELLOW}测试: ${name}${NC}"

    if [ -z "$data" ]; then
        response=$(curl -s -X ${method} "${BASE_URL}${url}" \
            -H "Authorization: Bearer ${USER_TOKEN}")
    else
        response=$(curl -s -X ${method} "${BASE_URL}${url}" \
            -H "Authorization: Bearer ${USER_TOKEN}" \
            -H "Content-Type: application/json" \
            -d "${data}")
    fi

    echo "Response: ${response}" | jq '.' 2>/dev/null || echo "${response}"

    if echo "${response}" | grep -q '"success":true'; then
        echo -e "${GREEN}✓ 测试通过${NC}\n"
    else
        echo -e "${RED}✗ 测试失败${NC}\n"
    fi
}

# 1. 用户登录获取 token
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}1. 用户登录${NC}"
echo -e "${BLUE}========================================${NC}\n"

response=$(curl -s -X POST "${BASE_URL}/auth/login/user" \
    -H "Content-Type: application/json" \
    -d '{"username":"user2","password":"password2"}')

echo "${response}" | jq '.'
USER_TOKEN=$(echo "${response}" | jq -r '.data.token' 2>/dev/null)

if [ -z "$USER_TOKEN" ] || [ "$USER_TOKEN" = "null" ]; then
    echo -e "${RED}登录失败，无法继续测试${NC}"
    exit 1
fi

echo -e "${GREEN}用户登录成功！Token: ${USER_TOKEN:0:20}...${NC}\n"

# 2. 添加测试收货地址
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}2. 添加收货地址${NC}"
echo -e "${BLUE}========================================${NC}\n"

# 先直接插入测试地址到数据库
ADDRESS_ID=$(sqlite3 /Users/posse/posse/code/demo2/InternalMall-main-test/backend/database/mall.db \
    "INSERT INTO addresses (user_id, receiver_name, phone, province, city, district, detail, is_default) \
     VALUES (2, '张三', '13800138000', '北京市', '北京市', '朝阳区', '建国路88号', 1); \
     SELECT last_insert_rowid();")

echo -e "${GREEN}已添加收货地址 ID: ${ADDRESS_ID}${NC}\n"

# 3. 添加商品到购物车
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}3. 添加商品到购物车${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "添加商品到购物车" "POST" "/cart" \
    '{"product_id":2,"quantity":1}'

test_api "获取购物车" "GET" "/cart"

# 获取购物车项ID
CART_ITEM_ID=$(curl -s -X GET "${BASE_URL}/cart" \
    -H "Authorization: Bearer ${USER_TOKEN}" | \
    jq -r '.data.items[0].id' 2>/dev/null)

echo -e "${YELLOW}购物车项ID: ${CART_ITEM_ID}${NC}\n"

# 4. 创建订单
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}4. 创建订单${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "创建订单" "POST" "/orders" \
    "{\"address_id\":${ADDRESS_ID},\"items\":[{\"product_id\":2,\"quantity\":1,\"cart_item_id\":${CART_ITEM_ID}}],\"remark\":\"请尽快发货\"}"

# 获取订单ID
ORDER_ID=$(curl -s -X POST "${BASE_URL}/orders" \
    -H "Authorization: Bearer ${USER_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "{\"address_id\":${ADDRESS_ID},\"items\":[{\"product_id\":3,\"quantity\":2}],\"remark\":\"测试订单\"}" | \
    jq -r '.data.id' 2>/dev/null)

echo -e "${YELLOW}订单ID: ${ORDER_ID}${NC}\n"

# 5. 获取用户订单列表
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}5. 获取订单列表${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "获取订单列表" "GET" "/orders"

test_api "获取待处理订单" "GET" "/orders?status=pending"

# 6. 获取订单详情
if [ ! -z "$ORDER_ID" ] && [ "$ORDER_ID" != "null" ]; then
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}6. 获取订单详情${NC}"
    echo -e "${BLUE}========================================${NC}\n"

    test_api "获取订单详情" "GET" "/orders/${ORDER_ID}"

    # 7. 取消订单
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}7. 取消订单${NC}"
    echo -e "${BLUE}========================================${NC}\n"

    test_api "取消订单" "PUT" "/orders/${ORDER_ID}/cancel"

    test_api "获取订单列表（取消后）" "GET" "/orders"
fi

# 8. 管理员测试
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}8. 管理员操作${NC}"
echo -e "${BLUE}========================================${NC}\n"

# 管理员登录
ADMIN_RESPONSE=$(curl -s -X POST "${BASE_URL}/auth/login/admin" \
    -H "Content-Type: application/json" \
    -d '{"username":"admin","password":"admin123"}')

ADMIN_TOKEN=$(echo "${ADMIN_RESPONSE}" | jq -r '.data.token' 2>/dev/null)

if [ ! -z "$ADMIN_TOKEN" ] && [ "$ADMIN_TOKEN" != "null" ]; then
    echo -e "${GREEN}管理员登录成功${NC}\n"

    # 管理员获取所有订单
    echo -e "${YELLOW}测试: 管理员获取所有订单${NC}"
    response=$(curl -s -X GET "${BASE_URL}/orders/admin/all" \
        -H "Authorization: Bearer ${ADMIN_TOKEN}")
    echo "Response: ${response}" | jq '.' 2>/dev/null || echo "${response}"

    if [ ! -z "$ORDER_ID" ] && [ "$ORDER_ID" != "null" ]; then
        # 管理员更新订单状态
        echo -e "\n${YELLOW}测试: 管理员更新订单状态${NC}"
        response=$(curl -s -X PUT "${BASE_URL}/orders/admin/${ORDER_ID}/status" \
            -H "Authorization: Bearer ${ADMIN_TOKEN}" \
            -H "Content-Type: application/json" \
            -d '{"status":"processing"}')
        echo "Response: ${response}" | jq '.' 2>/dev/null || echo "${response}"
    fi
else
    echo -e "${RED}管理员登录失败${NC}"
fi

echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}订单 API 测试完成！${NC}"
echo -e "${BLUE}========================================${NC}"
