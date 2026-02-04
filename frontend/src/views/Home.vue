<template>
  <div class="home-container">
    <el-card class="welcome-card">
      <template #header>
        <div class="card-header">
          <span class="title">欢迎使用企业内部福利商城</span>
        </div>
      </template>
      
      <div class="content">
        <el-row :gutter="20">
          <el-col :xs="24" :sm="12">
            <el-card shadow="hover" class="entry-card user-card">
              <div class="card-content">
                <el-icon class="icon" :size="60" color="#409EFF">
                  <User />
                </el-icon>
                <h2>用户入口</h2>
                <p>浏览商品、兑换福利</p>
                <el-button type="primary" size="large" @click="toUserLogin">
                  用户登录
                </el-button>
              </div>
            </el-card>
          </el-col>
          
          <el-col :xs="24" :sm="12">
            <el-card shadow="hover" class="entry-card admin-card">
              <div class="card-content">
                <el-icon class="icon" :size="60" color="#67C23A">
                  <Setting />
                </el-icon>
                <h2>管理员入口</h2>
                <p>管理商品、处理订单</p>
                <el-button type="success" size="large" @click="toAdminLogin">
                  管理员登录
                </el-button>
              </div>
            </el-card>
          </el-col>
        </el-row>

        <div class="test-link">
          <el-button type="info" link @click="toServiceTest">
            <el-icon><Connection /></el-icon>
            服务连通性测试
          </el-button>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { User, Setting, Connection } from '@element-plus/icons-vue'

const router = useRouter()

const toUserLogin = () => {
  router.push('/user/login')
}

const toAdminLogin = () => {
  router.push('/admin/login')
}

const toServiceTest = () => {
  router.push('/test')
}
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.welcome-card {
  width: 100%;
  max-width: 900px;
  border-radius: 10px;
}

.card-header {
  display: flex;
  justify-content: center;
  align-items: center;
}

.title {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.content {
  padding: 20px 0;
}

.entry-card {
  margin-bottom: 20px;
  transition: transform 0.3s;
  cursor: pointer;
}

.entry-card:hover {
  transform: translateY(-5px);
}

.card-content {
  text-align: center;
  padding: 30px 20px;
}

.icon {
  margin-bottom: 20px;
}

.card-content h2 {
  margin: 15px 0 10px;
  color: #303133;
}

.card-content p {
  color: #909399;
  margin-bottom: 25px;
  font-size: 14px;
}

.test-link {
  text-align: center;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #EBEEF5;
}

@media (max-width: 768px) {
  .title {
    font-size: 20px;
  }
  
  .entry-card {
    margin-bottom: 15px;
  }
}
</style>
