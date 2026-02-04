<template>
  <div class="user-manage">
    <el-container>
      <!-- 顶部导航栏 -->
      <el-header class="header">
        <div class="header-content">
          <div class="logo" @click="router.push('/admin/dashboard')">
            <el-icon :size="24"><Setting /></el-icon>
            <span>管理后台</span>
          </div>
          <div class="admin-info">
            <el-button @click="router.push('/admin/products')">商品管理</el-button>
            <el-button @click="router.push('/admin/orders')">订单管理</el-button>
            <el-button type="primary" @click="router.push('/admin/users')">用户管理</el-button>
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
        <el-card v-loading="loading">
          <!-- 筛选栏 -->
          <div class="filter-bar">
            <el-input
              v-model="queryParams.keyword"
              placeholder="搜索用户名"
              style="width: 200px"
              clearable
              @keyup.enter="handleSearch"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>

            <el-select
              v-model="queryParams.role"
              placeholder="用户角色"
              clearable
              style="width: 120px"
              @change="handleSearch"
            >
              <el-option label="全部角色" value="" />
              <el-option label="普通用户" value="user" />
              <el-option label="管理员" value="admin" />
            </el-select>

            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
            <el-button @click="handleReset">重置</el-button>
          </div>

          <!-- 用户统计 -->
          <div class="stats-bar">
            <el-statistic title="总用户数" :value="statistics.total_users || 0" />
            <el-statistic title="普通用户" :value="statistics.regular_users || 0" />
            <el-statistic title="管理员" :value="statistics.admin_users || 0" />
            <el-statistic title="活跃用户" :value="statistics.active_users || 0" />
            <el-statistic title="总积分" :value="statistics.total_points || 0" />
          </div>

          <!-- 用户列表 -->
          <el-table :data="users" style="margin-top: 20px" stripe>
            <el-table-column prop="id" label="ID" width="60" />
            <el-table-column prop="username" label="用户名" width="120" />
            <el-table-column prop="email" label="邮箱" min-width="180" />
            <el-table-column prop="phone" label="手机号" width="120" />
            <el-table-column prop="role" label="角色" width="100">
              <template #default="{ row }">
                <el-tag :type="row.role === 'admin' ? 'warning' : 'primary'" size="small">
                  {{ row.role === 'admin' ? '管理员' : '普通用户' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="points" label="积分" width="100" sortable>
              <template #default="{ row }">
                <el-text type="success">{{ row.points }}</el-text>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
                  {{ row.status === 'active' ? '正常' : '已禁用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="注册时间" width="180">
              <template #default="{ row }">
                {{ formatDate(row.created_at) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="280">
              <template #default="{ row }">
                <el-button size="small" @click="handleViewDetail(row)">
                  查看详情
                </el-button>
                <el-button size="small" type="warning" @click="handleAdjustPoints(row)">
                  调整积分
                </el-button>
                <el-button
                  size="small"
                  :type="row.status === 'active' ? 'danger' : 'success'"
                  @click="handleToggleStatus(row)"
                >
                  {{ row.status === 'active' ? '禁用' : '启用' }}
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <!-- 分页 -->
          <el-pagination
            v-if="pagination.total > 0"
            v-model:current-page="pagination.page"
            v-model:page-size="pagination.limit"
            :total="pagination.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadUsers"
            @current-change="loadUsers"
            style="margin-top: 20px; justify-content: flex-end"
          />
        </el-card>
      </el-main>
    </el-container>

    <!-- 用户详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      title="用户详情"
      width="700px"
    >
      <div v-if="currentUser" class="user-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="用户ID">
            {{ currentUser.id }}
          </el-descriptions-item>
          <el-descriptions-item label="用户名">
            {{ currentUser.username }}
          </el-descriptions-item>
          <el-descriptions-item label="邮箱">
            {{ currentUser.email }}
          </el-descriptions-item>
          <el-descriptions-item label="手机号">
            {{ currentUser.phone }}
          </el-descriptions-item>
          <el-descriptions-item label="角色">
            <el-tag :type="currentUser.role === 'admin' ? 'warning' : 'primary'">
              {{ currentUser.role === 'admin' ? '管理员' : '普通用户' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="积分">
            <el-text type="success" size="large">{{ currentUser.points }}</el-text>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="currentUser.status === 'active' ? 'success' : 'info'">
              {{ currentUser.status === 'active' ? '正常' : '已禁用' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="注册时间">
            {{ formatDate(currentUser.created_at) }}
          </el-descriptions-item>
        </el-descriptions>

        <el-divider />

        <h4>订单统计</h4>
        <el-row :gutter="20" v-if="orderStats">
          <el-col :span="6">
            <el-statistic title="总订单数" :value="orderStats.total_orders || 0" />
          </el-col>
          <el-col :span="6">
            <el-statistic title="已完成" :value="orderStats.completed_orders || 0" />
          </el-col>
          <el-col :span="6">
            <el-statistic title="已取消" :value="orderStats.cancelled_orders || 0" />
          </el-col>
          <el-col :span="6">
            <el-statistic title="消费积分" :value="orderStats.total_points_spent || 0" />
          </el-col>
        </el-row>

        <el-divider />

        <h4>积分历史（最近10条）</h4>
        <el-table :data="pointsHistory" size="small" max-height="300">
          <el-table-column prop="type" label="类型" width="120">
            <template #default="{ row }">
              <el-tag :type="getPointsTypeColor(row.type)" size="small">
                {{ getPointsTypeName(row.type) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="points" label="积分变化" width="100">
            <template #default="{ row }">
              <el-text :type="row.points > 0 ? 'success' : 'danger'">
                {{ row.points > 0 ? '+' : '' }}{{ row.points }}
              </el-text>
            </template>
          </el-table-column>
          <el-table-column prop="balance" label="剩余积分" width="100" />
          <el-table-column prop="source" label="说明" min-width="150" />
          <el-table-column prop="created_at" label="时间" width="180">
            <template #default="{ row }">
              {{ formatDate(row.created_at) }}
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-dialog>

    <!-- 调整积分对话框 -->
    <el-dialog
      v-model="pointsDialogVisible"
      title="调整用户积分"
      width="500px"
    >
      <el-form :model="pointsForm" label-width="100px">
        <el-form-item label="用户">
          <el-text>{{ pointsForm.user?.username }}</el-text>
        </el-form-item>
        <el-form-item label="当前积分">
          <el-text type="success" size="large">{{ pointsForm.user?.points }}</el-text>
        </el-form-item>
        <el-form-item label="积分变化" required>
          <el-input-number
            v-model="pointsForm.points"
            :min="-10000"
            :max="10000"
            :step="10"
          />
          <el-text type="info" size="small">正数为增加，负数为扣除</el-text>
        </el-form-item>
        <el-form-item label="调整原因" required>
          <el-input
            v-model="pointsForm.reason"
            type="textarea"
            :rows="3"
            placeholder="请输入调整原因"
          />
        </el-form-item>
        <el-form-item label="调整后积分">
          <el-text type="primary" size="large">
            {{ (pointsForm.user?.points || 0) + (pointsForm.points || 0) }}
          </el-text>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pointsDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirmAdjustPoints">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Setting,
  Search
} from '@element-plus/icons-vue'
import {
  getUsers,
  getUserById,
  adjustUserPoints,
  updateUserStatus
} from '@/api/admin'
import { getStatistics } from '@/api/admin'

const router = useRouter()
const authStore = useAuthStore()

// 数据
const users = ref([])
const loading = ref(false)
const pagination = reactive({
  page: 1,
  limit: 20,
  total: 0
})

const queryParams = reactive({
  keyword: '',
  role: ''
})

// 统计数据
const statistics = reactive({
  total_users: 0,
  regular_users: 0,
  admin_users: 0,
  active_users: 0,
  total_points: 0
})

// 用户详情
const detailVisible = ref(false)
const currentUser = ref(null)
const pointsHistory = ref([])
const orderStats = ref(null)

// 调整积分
const pointsDialogVisible = ref(false)
const pointsForm = reactive({
  user: null,
  points: 0,
  reason: ''
})

// 积分类型映射
const pointsTypeMap = {
  earn: '获得',
  spend: '消费',
  admin_add: '管理员增加',
  admin_deduct: '管理员扣除',
  refund: '退款'
}

const pointsTypeColorMap = {
  earn: 'success',
  spend: 'danger',
  admin_add: 'warning',
  admin_deduct: 'warning',
  refund: 'info'
}

// 获取积分类型名称
const getPointsTypeName = (type) => {
  return pointsTypeMap[type] || type
}

// 获取积分类型颜色
const getPointsTypeColor = (type) => {
  return pointsTypeColorMap[type] || 'info'
}

// 加载用户列表
const loadUsers = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      limit: pagination.limit
    }

    if (queryParams.keyword) {
      params.keyword = queryParams.keyword
    }

    if (queryParams.role) {
      params.role = queryParams.role
    }

    const res = await getUsers(params)
    users.value = res.data.users
    pagination.total = res.data.pagination.total
  } catch (error) {
    console.error('获取用户列表失败:', error)
    ElMessage.error('获取用户列表失败')
  } finally {
    loading.value = false
  }
}

// 加载统计数据
const loadStatistics = async () => {
  try {
    const res = await getStatistics('users')
    Object.assign(statistics, res.data.userStats)
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

// 搜索
const handleSearch = () => {
  pagination.page = 1
  loadUsers()
}

// 重置
const handleReset = () => {
  queryParams.keyword = ''
  queryParams.role = ''
  pagination.page = 1
  loadUsers()
}

// 查看用户详情
const handleViewDetail = async (user) => {
  try {
    const res = await getUserById(user.id)
    currentUser.value = res.data.user
    pointsHistory.value = res.data.pointsHistory || []
    orderStats.value = res.data.orderStats
    detailVisible.value = true
  } catch (error) {
    console.error('获取用户详情失败:', error)
    ElMessage.error('获取用户详情失败')
  }
}

// 调整积分
const handleAdjustPoints = (user) => {
  pointsForm.user = user
  pointsForm.points = 0
  pointsForm.reason = ''
  pointsDialogVisible.value = true
}

// 确认调整积分
const handleConfirmAdjustPoints = async () => {
  if (!pointsForm.points || pointsForm.points === 0) {
    ElMessage.warning('请输入有效的积分数值')
    return
  }

  if (!pointsForm.reason.trim()) {
    ElMessage.warning('请输入调整原因')
    return
  }

  try {
    await adjustUserPoints(pointsForm.user.id, {
      points: pointsForm.points,
      reason: pointsForm.reason
    })

    ElMessage.success('积分调整成功')
    pointsDialogVisible.value = false

    // 重新加载数据
    loadUsers()
    loadStatistics()
  } catch (error) {
    console.error('调整积分失败:', error)
    ElMessage.error(error.response?.data?.message || '调整积分失败')
  }
}

// 切换用户状态
const handleToggleStatus = async (user) => {
  const newStatus = user.status === 'active' ? 'inactive' : 'active'
  const statusText = newStatus === 'active' ? '启用' : '禁用'

  try {
    await ElMessageBox.confirm(
      `确定要${statusText}用户 "${user.username}" 吗？`,
      '确认操作',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await updateUserStatus(user.id, { status: newStatus })
    ElMessage.success(`用户已${statusText}`)

    // 重新加载数据
    loadUsers()
    loadStatistics()
  } catch (error) {
    // 取消操作
  }
}

// 格式化日期
const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 登出
const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await authStore.logout()
    router.push('/admin/login')
  } catch (e) {
    // 取消登出
  }
}

// 初始化
onMounted(() => {
  loadUsers()
  loadStatistics()
})
</script>

<style scoped>
.user-manage {
  height: 100vh;
  background-color: #f5f5f5;
  overflow-y: scroll;
}

.user-manage .el-container {
  height: 100%;
  display: flex;
  flex-direction: column;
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

.admin-info {
  display: flex;
  align-items: center;
  gap: 15px;
  flex-wrap: wrap;
}

.main {
  padding: 20px;
  width: 1400px;
  margin: 0 auto;
  flex: 1;
  overflow: hidden;
}

.main .el-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.main .el-card .el-card__body {
  flex: 1;
  overflow: auto;
}

.main .el-card .el-table {
  overflow: visible;
}

.filter-bar {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #eee;
}

.stats-bar {
  display: flex;
  gap: 30px;
  margin-bottom: 20px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.user-detail {
  padding: 10px 0;
}

.user-detail h4 {
  margin: 15px 0 10px;
  color: #303133;
}

@media (max-width: 768px) {
  .filter-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .stats-bar {
    flex-direction: column;
    gap: 15px;
  }
}
</style>
