#!/bin/bash

BASE_URL="http://localhost:3000/api"

echo "=== 购物车API测试 ==="
echo ""

# 1. 用户登录获取token
echo "1. 用户登录..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login/user" \
  -H "Content-Type: application/json" \
  -d '{"username":"user1","password":"password1"}')

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.data.token')
USER_POINTS=$(echo $LOGIN_RESPONSE | jq -r '.data.user.points')

if [ "$TOKEN" = "null" ]; then
  echo "❌ 登录失败"
  exit 1
fi

echo "✅ 登录成功"
echo "Token: ${TOKEN:0:20}..."
echo "用户积分: $USER_POINTS"
echo ""

# 2. 获取购物车（初始应为空）
echo "2. 获取购物车（初始）..."
CART_RESPONSE=$(curl -s -X GET "$BASE_URL/cart" \
  -H "Authorization: Bearer $TOKEN")
echo $CART_RESPONSE | jq '.'
echo ""

# 3. 添加商品到购物车
echo "3. 添加商品1（数量2）到购物车..."
ADD_RESPONSE=$(curl -s -X POST "$BASE_URL/cart" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"product_id":1,"quantity":2}')
echo $ADD_RESPONSE | jq '.'
echo ""

# 4. 再次添加相同商品（应增加数量）
echo "4. 再次添加商品1（数量1）..."
ADD2_RESPONSE=$(curl -s -X POST "$BASE_URL/cart" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"product_id":1,"quantity":1}')
echo $ADD2_RESPONSE | jq '.'
echo ""

# 5. 添加另一个商品
echo "5. 添加商品2（数量1）..."
ADD3_RESPONSE=$(curl -s -X POST "$BASE_URL/cart" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"product_id":2,"quantity":1}')
echo $ADD3_RESPONSE | jq '.'
echo ""

# 6. 获取购物车查看商品
echo "6. 获取购物车（应有2个商品）..."
CART2_RESPONSE=$(curl -s -X GET "$BASE_URL/cart" \
  -H "Authorization: Bearer $TOKEN")
echo $CART2_RESPONSE | jq '.'

ITEM_COUNT=$(echo $CART2_RESPONSE | jq '.data.item_count')
TOTAL_POINTS=$(echo $CART2_RESPONSE | jq '.data.total_points')
echo "购物车商品数: $ITEM_COUNT"
echo "总积分: $TOTAL_POINTS"
echo ""

# 7. 更新商品数量
CART_ITEM_ID=$(echo $CART2_RESPONSE | jq -r '.data.items[0].id')
echo "7. 更新购物车项${CART_ITEM_ID}的数量为5..."
UPDATE_RESPONSE=$(curl -s -X PUT "$BASE_URL/cart/$CART_ITEM_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"quantity":5}')
echo $UPDATE_RESPONSE | jq '.'
echo ""

# 8. 再次获取购物车
echo "8. 获取购物车（数量已更新）..."
CART3_RESPONSE=$(curl -s -X GET "$BASE_URL/cart" \
  -H "Authorization: Bearer $TOKEN")
echo $CART3_RESPONSE | jq '.'
echo ""

# 9. 删除一个商品
CART_ITEM_ID2=$(echo $CART3_RESPONSE | jq -r '.data.items[1].id')
echo "9. 删除购物车项${CART_ITEM_ID2}..."
DELETE_RESPONSE=$(curl -s -X DELETE "$BASE_URL/cart/$CART_ITEM_ID2" \
  -H "Authorization: Bearer $TOKEN")
echo $DELETE_RESPONSE | jq '.'
echo ""

# 10. 最终购物车状态
echo "10. 最终购物车状态..."
FINAL_CART=$(curl -s -X GET "$BASE_URL/cart" \
  -H "Authorization: Bearer $TOKEN")
echo $FINAL_CART | jq '.'
echo ""

# 11. 测试错误情况
echo "11. 测试添加不存在的商品..."
ERROR_RESPONSE=$(curl -s -X POST "$BASE_URL/cart" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"product_id":9999,"quantity":1}')
echo $ERROR_RESPONSE | jq '.'
echo ""

echo "=== 测试完成 ==="
