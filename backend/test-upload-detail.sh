#!/bin/bash

echo "=== 详细测试图片上传 ==="
echo ""

# 1. 登录
echo "1. 管理员登录..."
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login/admin \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' | jq -r '.data.token')

echo "Token: ${TOKEN:0:50}..."
echo ""

# 2. 创建测试图片
echo "2. 创建测试图片..."
echo "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" | base64 -D > /tmp/test.png
echo "图片大小: $(ls -lh /tmp/test.png | awk '{print $5}')"
echo ""

# 3. 上传图片
echo "3. 上传图片..."
RESPONSE=$(curl -s -X POST http://localhost:3000/api/upload/image \
  -H "Authorization: Bearer $TOKEN" \
  -F "image=@/tmp/test.png")

echo "响应内容:"
echo $RESPONSE | jq .
echo ""

# 4. 检查图片URL
if echo $RESPONSE | jq -e '.success == true' > /dev/null; then
  IMAGE_URL=$(echo $RESPONSE | jq -r '.data.url')
  echo "4. 测试图片访问..."
  echo "图片URL: http://localhost:3000$IMAGE_URL"
  
  # 测试通过后端直接访问
  echo ""
  echo "通过后端访问:"
  curl -s -o /dev/null -w "HTTP状态码: %{http_code}\n" http://localhost:3000$IMAGE_URL
  
  # 测试通过前端代理访问
  echo ""
  echo "通过前端代理访问:"
  curl -s -o /dev/null -w "HTTP状态码: %{http_code}\n" http://localhost:5174$IMAGE_URL
fi

echo ""
echo "=== 测试完成 ==="
