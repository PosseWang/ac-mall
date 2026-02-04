#!/bin/bash

# 企业内部福利商城 - 购物车 API 测试脚本
# 使用 curl 进行购物车 API 测试

BASE_URL="http://localhost:3000/api"
USER_TOKEN=""

# 颜色输出
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}购物车 API 测试${NC}"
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
    -d '{"username":"user1","password":"password1"}')

echo "${response}" | jq '.'
USER_TOKEN=$(echo "${response}" | jq -r '.data.token' 2>/dev/null)

if [ -z "$USER_TOKEN" ] || [ "$USER_TOKEN" = "null" ]; then
    echo -e "${RED}登录失败，无法继续测试${NC}"
    exit 1
fi

echo -e "${GREEN}用户登录成功！Token: ${USER_TOKEN:0:20}...${NC}\n"

# 2. 获取购物车（空购物车）
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}2. 获取购物车（空购物车）${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "获取购物车" "GET" "/cart"

# 3. 添加商品到购物车
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}3. 添加商品到购物车${NC}"
echo -e "${BLUE}========================================${NC}\n"

# 先获取一个商品ID
PRODUCT_ID=$(curl -s -X GET "${BASE_URL}/products?limit=1" | \
    jq -r '.data.products[0].id' 2>/dev/null)

if [ -z "$PRODUCT_ID" ] || [ "$PRODUCT_ID" = "null" ]; then
    echo -e "${RED}没有可用商品，请先创建商品${NC}"
    exit 1
fi

echo -e "${YELLOW}使用商品ID: ${PRODUCT_ID}${NC}\n"

test_api "添加商品到购物车（数量1）" "POST" "/cart" \
    "{\"product_id\":${PRODUCT_ID},\"quantity\":1}"

test_api "添加相同商品（数量增加）" "POST" "/cart" \
    "{\"product_id\":${PRODUCT_ID},\"quantity\":2}"

# 4. 获取购物车（有商品）
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}4. 获取购物车（有商品）${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "获取购物车" "GET" "/cart"

# 获取购物车项ID
CART_ITEM_ID=$(curl -s -X GET "${BASE_URL}/cart" \
    -H "Authorization: Bearer ${USER_TOKEN}" | \
    jq -r '.data.items[0].id' 2>/dev/null)

echo -e "${YELLOW}购物车项ID: ${CART_ITEM_ID}${NC}\n"

# 5. 更新购物车商品数量
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}5. 更新购物车商品数量${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "更新商品数量为5" "PUT" "/cart/${CART_ITEM_ID}" \
    '{"quantity":5}'

test_api "更新商品数量为1" "PUT" "/cart/${CART_ITEM_ID}" \
    '{"quantity":1}'

# 6. 测试边界条件
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}6. 测试边界条件${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "添加数量为0（应该失败）" "POST" "/cart" \
    "{\"product_id\":${PRODUCT_ID},\"quantity\":0}"

test_api "更新数量为0（应该失败）" "PUT" "/cart/${CART_ITEM_ID}" \
    '{"quantity":0}'

test_api "添加不存在的商品" "POST" "/cart" \
    '{"product_id":99999,"quantity":1}'

# 7. 获取另一个商品ID进行测试
PRODUCT_ID_2=$(curl -s -X GET "${BASE_URL}/products?limit=2" | \
    jq -r '.data.products[1].id' 2>/dev/null)

if [ ! -z "$PRODUCT_ID_2" ] && [ "$PRODUCT_ID_2" != "null" ]; then
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}8. 添加多个商品${NC}"
    echo -e "${BLUE}========================================${NC}\n"

    test_api "添加第二个商品" "POST" "/cart" \
        "{\"product_id\":${PRODUCT_ID_2},\"quantity\":2}"

    test_api "获取购物车（多个商品）" "GET" "/cart"
fi

# 8. 删除单个购物车商品
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}9. 删除单个购物车商品${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "删除购物车商品" "DELETE" "/cart/${CART_ITEM_ID}"

test_api "获取购物车（删除后）" "GET" "/cart"

# 9. 批量删除
if [ ! -z "$PRODUCT_ID_2" ] && [ "$PRODUCT_ID_2" != "null" ]; then
    # 重新添加商品
    curl -s -X POST "${BASE_URL}/cart" \
        -H "Authorization: Bearer ${USER_TOKEN}" \
        -H "Content-Type: application/json" \
        -d "{\"product_id\":${PRODUCT_ID},\"quantity\":1}" > /dev/null

    CART_ITEMS=$(curl -s -X GET "${BASE_URL}/cart" \
        -H "Authorization: Bearer ${USER_TOKEN}" | \
        jq -r '.data.items | map(.id | tonumber) | @json' 2>/dev/null)

    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}10. 批量删除购物车商品${NC}"
    echo -e "${BLUE}========================================${NC}\n"

    test_api "批量删除购物车商品" "POST" "/cart/batch-remove" \
        "{\"ids\":${CART_ITEMS}}"

    test_api "获取购物车（批量删除后）" "GET" "/cart"
fi

# 10. 清空购物车
# 先添加一些商品
curl -s -X POST "${BASE_URL}/cart" \
    -H "Authorization: Bearer ${USER_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "{\"product_id\":${PRODUCT_ID},\"quantity\":1}" > /dev/null

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}11. 清空购物车${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "清空购物车" "DELETE" "/cart"

test_api "获取购物车（清空后）" "GET" "/cart"

echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}购物车 API 测试完成！${NC}"
echo -e "${BLUE}========================================${NC}"
