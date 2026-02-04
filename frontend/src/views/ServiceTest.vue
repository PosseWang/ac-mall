<template>
  <div class="test-container">
    <el-card class="test-card">
      <template #header>
        <div class="card-header">
          <el-button type="primary" link @click="$router.push('/')">
            <el-icon><ArrowLeft /></el-icon>
            返回首页
          </el-button>
          <span class="title">服务连通性测试</span>
          <span></span>
        </div>
      </template>

      <div class="test-content">
        <el-space direction="vertical" :size="20" style="width: 100%">
          <!-- 后端服务测试 -->
          <el-card shadow="hover">
            <template #header>
              <div class="section-header">
                <el-icon :size="20"><Connection /></el-icon>
                <span>后端服务健康检查</span>
              </div>
            </template>
            <div class="test-item">
              <el-button 
                type="primary" 
                @click="testHealth" 
                :loading="healthLoading"
              >
                测试健康检查接口
              </el-button>
              <div v-if="healthResult" class="result-box" :class="healthResult.success ? 'success' : 'error'">
                <div class="result-title">
                  <el-icon>
                    <component :is="healthResult.success ? 'SuccessFilled' : 'CircleCloseFilled'" />
                  </el-icon>
                  {{ healthResult.success ? '成功' : '失败' }}
                </div>
                <pre>{{ JSON.stringify(healthResult, null, 2) }}</pre>
              </div>
            </div>
          </el-card>

          <!-- 数据库连接测试 -->
          <el-card shadow="hover">
            <template #header>
              <div class="section-header">
                <el-icon :size="20"><Coin /></el-icon>
                <span>数据库连接测试</span>
              </div>
            </template>
            <div class="test-item">
              <el-button 
                type="success" 
                @click="testDB" 
                :loading="dbLoading"
              >
                测试数据库连接
              </el-button>
              <div v-if="dbResult" class="result-box" :class="dbResult.success ? 'success' : 'error'">
                <div class="result-title">
                  <el-icon>
                    <component :is="dbResult.success ? 'SuccessFilled' : 'CircleCloseFilled'" />
                  </el-icon>
                  {{ dbResult.success ? '成功' : '失败' }}
                </div>
                <pre>{{ JSON.stringify(dbResult, null, 2) }}</pre>
              </div>
            </div>
          </el-card>

          <!-- 一键测试所有 -->
          <el-card shadow="hover">
            <el-button 
              type="warning" 
              size="large" 
              @click="testAll" 
              :loading="allLoading"
              style="width: 100%"
            >
              <el-icon><Refresh /></el-icon>
              一键测试所有服务
            </el-button>
          </el-card>
        </el-space>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { 
  ArrowLeft, 
  Connection, 
  Coin, 
  Refresh,
  SuccessFilled,
  CircleCloseFilled
} from '@element-plus/icons-vue'
import { healthCheck, testDatabase } from '@/api/test'

const healthLoading = ref(false)
const healthResult = ref(null)
const dbLoading = ref(false)
const dbResult = ref(null)
const allLoading = ref(false)

// 测试健康检查
const testHealth = async () => {
  healthLoading.value = true
  healthResult.value = null
  
  try {
    const res = await healthCheck()
    healthResult.value = res
    ElMessage.success('健康检查通过')
  } catch (error) {
    healthResult.value = {
      success: false,
      message: error.message || '请求失败',
      error: error.toString()
    }
    ElMessage.error('健康检查失败')
  } finally {
    healthLoading.value = false
  }
}

// 测试数据库
const testDB = async () => {
  dbLoading.value = true
  dbResult.value = null
  
  try {
    const res = await testDatabase()
    dbResult.value = res
    ElMessage.success('数据库连接正常')
  } catch (error) {
    dbResult.value = {
      success: false,
      message: error.message || '请求失败',
      error: error.toString()
    }
    ElMessage.error('数据库连接失败')
  } finally {
    dbLoading.value = false
  }
}

// 测试所有
const testAll = async () => {
  allLoading.value = true
  await testHealth()
  await testDB()
  allLoading.value = false
  
  if (healthResult.value?.success && dbResult.value?.success) {
    ElMessage.success('所有服务测试通过！')
  } else {
    ElMessage.warning('部分服务测试未通过，请检查')
  }
}
</script>

<style scoped>
.test-container {
  min-height: 100vh;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.test-card {
  max-width: 900px;
  margin: 0 auto;
  border-radius: 10px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.test-content {
  padding: 20px 0;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 500;
}

.test-item {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.result-box {
  padding: 15px;
  border-radius: 8px;
  background-color: #f5f7fa;
  border: 1px solid #dcdfe6;
}

.result-box.success {
  background-color: #f0f9ff;
  border-color: #67c23a;
}

.result-box.error {
  background-color: #fef0f0;
  border-color: #f56c6c;
}

.result-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
  margin-bottom: 10px;
  font-size: 16px;
}

.result-box.success .result-title {
  color: #67c23a;
}

.result-box.error .result-title {
  color: #f56c6c;
}

.result-box pre {
  background-color: #fff;
  padding: 10px;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 12px;
  line-height: 1.6;
  margin: 0;
}
</style>
