<template>
  <div class="login-container">
    <el-card class="login-card">
      <template #header>
        <div class="card-header">
          <el-icon :size="40" color="#67C23A"><Setting /></el-icon>
          <h2>管理员登录</h2>
        </div>
      </template>

      <el-form :model="form" :rules="rules" ref="formRef" label-width="0">
        <el-form-item prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入管理员账号"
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
            type="success" 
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
        <el-alert
          title="管理员测试账号"
          type="success"
          :closable="false"
          show-icon
        >
          <template #default>
            <div class="admin-info" @click="fillAccount">
              <strong>账号：</strong>admin<br>
              <strong>密码：</strong>admin123<br>
              <span style="font-size: 12px; color: #909399;">点击此处快速填充</span>
            </div>
          </template>
        </el-alert>
      </div>

      <div class="footer-links">
        <el-button type="primary" link @click="$router.push('/')">
          <el-icon><ArrowLeft /></el-icon>
          返回首页
        </el-button>
        <el-button type="info" link @click="$router.push('/user/login')">
          用户登录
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
import { Setting, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'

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
    { required: true, message: '请输入管理员账号', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ]
}

// 填充管理员账号
const fillAccount = () => {
  form.username = 'admin'
  form.password = 'admin123'
}

// 登录
const handleLogin = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    loading.value = true
    const success = await authStore.loginAsAdmin(form.username, form.password)
    loading.value = false
    
    if (success) {
      // 登录成功，跳转到管理后台
      router.push('/admin/dashboard')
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
  background: linear-gradient(135deg, #67C23A 0%, #85CE61 100%);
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

.admin-info {
  cursor: pointer;
  padding: 5px;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.admin-info:hover {
  background-color: rgba(103, 194, 58, 0.1);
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
