<template>
  <div class="admin-layout">
    <el-container>
      <!-- 顶部导航栏 -->
      <el-header class="header">
        <div class="header-content">
          <div class="logo" @click="router.push('/admin/dashboard')">
            <el-icon :size="24"><Setting /></el-icon>
            <span>管理后台</span>
          </div>
          <div class="user-info">
            <el-button @click="router.push('/admin/products')">商品管理</el-button>
            <el-button @click="router.push('/admin/orders')">订单管理</el-button>
            <el-button @click="router.push('/admin/users')">用户管理</el-button>
            <el-button @click="router.push('/admin/statistics')">数据统计</el-button>
            <el-text>管理员：{{ authStore.user?.username }}</el-text>
            <el-button type="danger" size="small" @click="handleLogout">
              退出登录
            </el-button>
          </div>
        </div>
      </el-header>

      <!-- 主体内容 -->
      <el-main class="main">
        <el-row :gutter="20">
          <el-col :xs="24" :sm="12" :md="8">
            <el-card shadow="hover" class="menu-card" @click="$router.push('/admin/products')">
              <div class="card-content">
                <el-icon :size="50" color="#409EFF"><Goods /></el-icon>
                <h3>商品管理</h3>
                <p>管理商品信息、库存、上下架</p>
              </div>
            </el-card>
          </el-col>
          
          <el-col :xs="24" :sm="12" :md="8">
            <el-card shadow="hover" class="menu-card" @click="router.push('/admin/orders')">
              <div class="card-content">
                <el-icon :size="50" color="#67C23A"><List /></el-icon>
                <h3>订单管理</h3>
                <p>处理订单、发货、状态更新</p>
              </div>
            </el-card>
          </el-col>
          
          <el-col :xs="24" :sm="12" :md="8">
            <el-card shadow="hover" class="menu-card" @click="router.push('/admin/users')">
              <div class="card-content">
                <el-icon :size="50" color="#E6A23C"><User /></el-icon>
                <h3>用户管理</h3>
                <p>管理用户、调整积分、启用禁用</p>
              </div>
            </el-card>
          </el-col>

          <el-col :xs="24" :sm="12" :md="8">
            <el-card shadow="hover" class="menu-card" @click="router.push('/admin/statistics')">
              <div class="card-content">
                <el-icon :size="50" color="#909399"><DataAnalysis /></el-icon>
                <h3>数据统计</h3>
                <p>销售报表、用户分析、积分统计</p>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </el-main>
    </el-container>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { Setting, Goods, List, User, DataAnalysis } from '@element-plus/icons-vue'
import { ElMessageBox } from 'element-plus'

const router = useRouter()
const authStore = useAuthStore()

// 登出
const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await authStore.logout()
    router.push('/')
  } catch (e) {
    // 取消登出
  }
}
</script>

<style scoped>
.admin-layout {
  height: 100vh;
  background-color: #f5f5f5;
  overflow-y: scroll;
}

.header {
  background-color: #fff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.header-content {
  height: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 20px;
  font-weight: bold;
  color: #67C23A;
  cursor: pointer;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.main {
  padding: 20px;
  width: 1400px;
  margin: 0 auto;
}

.menu-card {
  cursor: pointer;
  transition: all 0.3s;
  margin-bottom: 20px;
}

.menu-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.menu-card.disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.menu-card.disabled:hover {
  transform: none;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.card-content {
  text-align: center;
  padding: 30px 20px;
}

.card-content h3 {
  margin: 15px 0 10px;
  color: #303133;
  font-size: 18px;
}

.card-content p {
  color: #909399;
  font-size: 14px;
  margin: 0;
}
</style>
