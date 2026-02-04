<template>
  <div class="login-container">
    <el-card class="login-card">
      <template #header>
        <div class="card-header">
          <el-icon :size="40" color="#409EFF"><User /></el-icon>
          <h2>用户登录</h2>
        </div>
      </template>

      <el-form :model="form" :rules="rules" ref="formRef" label-width="0">
        <el-form-item prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入用户名"
            size="large"
            prefix-icon="User"
            clearable
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            prefix-icon="Lock"
            show-password
            clearable
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-form-item>
          <el-button 
            type="primary" 
            size="large" 
            style="width: 100%"
            :loading="loading"
            @click="handleLogin"
          >
            登录
          </el-button>
        </el-form-item>
      </el-form>

      <div class="test-accounts">
        <el-divider>测试账号</el-divider>
        <div class="account-list">
          <el-tag 
            v-for="account in testAccounts" 
            :key="account.username"
            class="account-tag"
            type="info"
            @click="fillAccount(account)"
          >
            {{ account.username }} / {{ account.password }} (积分: {{ account.points }})
          </el-tag>
        </div>
      </div>

      <div class="footer-links">
        <el-button type="primary" link @click="$router.push('/')">
          <el-icon><ArrowLeft /></el-icon>
          返回首页
        </el-button>
        <el-button type="success" link @click="$router.push('/admin/login')">
          管理员登录
          <el-icon><ArrowRight /></el-icon>
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { User, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'

const router = useRouter()
const authStore = useAuthStore()

const formRef = ref(null)
const loading = ref(false)

const form = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ]
}

const testAccounts = [
  { username: 'user1', password: 'password1', points: 100 },
  { username: 'user2', password: 'password2', points: 200 },
  { username: 'user3', password: 'password3', points: 150 }
]

// 填充账号信息
const fillAccount = (account) => {
  form.username = account.username
  form.password = account.password
}

// 登录
const handleLogin = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    loading.value = true
    const success = await authStore.loginAsUser(form.username, form.password)
    loading.value = false
    
    if (success) {
      // 登录成功，跳转到商品列表页面
      router.push('/user/products')
    }
  })
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-card {
  width: 100%;
  max-width: 450px;
  border-radius: 10px;
}

.card-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.card-header h2 {
  margin: 0;
  color: #303133;
}

.test-accounts {
  margin-top: 20px;
}

.account-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.account-tag {
  cursor: pointer;
  padding: 10px;
  font-size: 14px;
  text-align: center;
  transition: all 0.3s;
}

.account-tag:hover {
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.footer-links {
  display: flex;
  justify-content: space-between;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #EBEEF5;
}

@media (max-width: 768px) {
  .login-card {
    max-width: 100%;
  }
}
</style>
