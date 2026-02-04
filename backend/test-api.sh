#!/bin/bash

# 企业内部福利商城 API 测试脚本
# 使用 curl 进行 API 测试

BASE_URL="http://localhost:3000/api"
ADMIN_TOKEN=""
USER_TOKEN=""

# 颜色输出
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}企业内部福利商城 API 测试${NC}"
echo -e "${BLUE}========================================${NC}\n"

# 测试函数
test_api() {
    local name=$1
    local method=$2
    local url=$3
    local data=$4
    local token=$5
    
    echo -e "${BLUE}测试: ${name}${NC}"
    
    if [ -z "$token" ]; then
        if [ -z "$data" ]; then
            response=$(curl -s -X ${method} "${BASE_URL}${url}")
        else
            response=$(curl -s -X ${method} "${BASE_URL}${url}" \
                -H "Content-Type: application/json" \
                -d "${data}")
        fi
    else
        if [ -z "$data" ]; then
            response=$(curl -s -X ${method} "${BASE_URL}${url}" \
                -H "Authorization: Bearer ${token}")
        else
            response=$(curl -s -X ${method} "${BASE_URL}${url}" \
                -H "Authorization: Bearer ${token}" \
                -H "Content-Type: application/json" \
                -d "${data}")
        fi
    fi
    
    echo "Response: ${response}" | jq '.' 2>/dev/null || echo "${response}"
    
    if echo "${response}" | grep -q '"success":true'; then
        echo -e "${GREEN}✓ 测试通过${NC}\n"
    else
        echo -e "${RED}✗ 测试失败${NC}\n"
    fi
}

# 1. 管理员登录
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}1. 认证接口测试${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "管理员登录" "POST" "/auth/login/admin" \
    '{"username":"admin","password":"admin123"}'

# 提取token
ADMIN_TOKEN=$(curl -s -X POST "${BASE_URL}/auth/login/admin" \
    -H "Content-Type: application/json" \
    -d '{"username":"admin","password":"admin123"}' | \
    jq -r '.data.token' 2>/dev/null)

echo "Admin Token: ${ADMIN_TOKEN:0:20}..."
echo ""

# 2. 用户登录
test_api "用户登录" "POST" "/auth/login/user" \
    '{"username":"user1","password":"password1"}'

USER_TOKEN=$(curl -s -X POST "${BASE_URL}/auth/login/user" \
    -H "Content-Type: application/json" \
    -d '{"username":"user1","password":"password1"}' | \
    jq -r '.data.token' 2>/dev/null)

echo "User Token: ${USER_TOKEN:0:20}..."
echo ""

# 3. 分类接口测试
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}2. 分类管理接口测试${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "获取所有分类" "GET" "/categories"

test_api "获取分类详情" "GET" "/categories/1"

test_api "创建分类（管理员）" "POST" "/categories" \
    '{"name":"图书文娱","description":"图书、文娱用品","sort_order":4}' \
    "${ADMIN_TOKEN}"

# 4. 商品接口测试
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}3. 商品管理接口测试${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "获取商品列表" "GET" "/products"

test_api "获取商品列表（分页）" "GET" "/products?page=1&limit=5"

test_api "创建商品（管理员）" "POST" "/products" \
    '{
        "name":"蓝牙耳机",
        "description":"高品质蓝牙耳机，降噪效果好",
        "category_id":1,
        "points":200,
        "stock":50,
        "image_url":"/uploads/headphone.jpg"
    }' \
    "${ADMIN_TOKEN}"

# 获取刚创建的商品ID
PRODUCT_ID=$(curl -s -X GET "${BASE_URL}/products?limit=1&sort=created_at&order=desc" | \
    jq -r '.data.products[0].id' 2>/dev/null)

if [ ! -z "$PRODUCT_ID" ] && [ "$PRODUCT_ID" != "null" ]; then
    echo "Created Product ID: ${PRODUCT_ID}"
    echo ""
    
    test_api "获取商品详情" "GET" "/products/${PRODUCT_ID}"
    
    test_api "更新商品（管理员）" "PUT" "/products/${PRODUCT_ID}" \
        '{"name":"蓝牙耳机Pro","points":250,"stock":30}' \
        "${ADMIN_TOKEN}"
    
    test_api "更新商品库存（管理员）" "PUT" "/products/${PRODUCT_ID}/stock" \
        '{"stock":100}' \
        "${ADMIN_TOKEN}"
    
    test_api "下架商品（管理员）" "PUT" "/products/${PRODUCT_ID}/status" \
        '{"status":"inactive"}' \
        "${ADMIN_TOKEN}"
    
    test_api "上架商品（管理员）" "PUT" "/products/${PRODUCT_ID}/status" \
        '{"status":"active"}' \
        "${ADMIN_TOKEN}"
fi

# 5. 权限测试
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}4. 权限验证测试${NC}"
echo -e "${BLUE}========================================${NC}\n"

test_api "用户尝试创建商品（应该失败）" "POST" "/products" \
    '{"name":"测试商品","category_id":1,"points":100,"stock":10}' \
    "${USER_TOKEN}"

test_api "未登录尝试创建商品（应该失败）" "POST" "/products" \
    '{"name":"测试商品","category_id":1,"points":100,"stock":10}'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}测试完成！${NC}"
echo -e "${BLUE}========================================${NC}"
