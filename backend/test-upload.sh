#!/bin/bash

echo "=== 测试图片上传功能 ==="
echo ""

# 1. 管理员登录获取token
echo "1. 管理员登录..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login/admin \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123"
  }')

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.data.token')

if [ "$TOKEN" == "null" ] || [ -z "$TOKEN" ]; then
  echo "❌ 登录失败"
  echo $LOGIN_RESPONSE | jq .
  exit 1
fi

echo "✅ 登录成功，获取到token"
echo ""

# 2. 创建测试图片
echo "2. 创建测试图片..."
# 创建一个简单的1x1像素PNG图片
echo "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" | base64 -d > /tmp/test-image.png
echo "✅ 测试图片已创建: /tmp/test-image.png"
echo ""

# 3. 测试图片上传
echo "3. 测试图片上传..."
UPLOAD_RESPONSE=$(curl -s -X POST http://localhost:3000/api/upload/image \
  -H "Authorization: Bearer $TOKEN" \
  -F "image=@/tmp/test-image.png")

echo $UPLOAD_RESPONSE | jq .

if echo $UPLOAD_RESPONSE | jq -e '.success == true' > /dev/null; then
  echo "✅ 图片上传成功"
  IMAGE_URL=$(echo $UPLOAD_RESPONSE | jq -r '.data.url')
  echo "图片URL: $IMAGE_URL"
  
  # 4. 测试图片访问
  echo ""
  echo "4. 测试图片访问..."
  HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000$IMAGE_URL)
  if [ "$HTTP_CODE" == "200" ]; then
    echo "✅ 图片可以正常访问 (HTTP $HTTP_CODE)"
  else
    echo "❌ 图片访问失败 (HTTP $HTTP_CODE)"
  fi
else
  echo "❌ 图片上传失败"
fi

echo ""
echo "=== 测试完成 ==="
