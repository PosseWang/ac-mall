<template>
  <div class="order-manage">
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
            <el-button type="primary" @click="router.push('/admin/orders')">订单管理</el-button>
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
        <el-card v-loading="loading">
          <!-- 筛选栏 -->
          <div class="filter-bar">
            <el-input
              v-model="queryParams.order_no"
              placeholder="搜索订单号"
              style="width: 200px"
              clearable
              @keyup.enter="handleSearch"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>

            <el-select
              v-model="queryParams.status"
              placeholder="订单状态"
              clearable
              style="width: 120px"
              @change="handleSearch"
            >
              <el-option label="全部状态" value="" />
              <el-option label="待处理" value="pending" />
              <el-option label="处理中" value="processing" />
              <el-option label="已发货" value="shipped" />
              <el-option label="已完成" value="completed" />
              <el-option label="已取消" value="cancelled" />
            </el-select>

            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
            <el-button @click="handleReset">重置</el-button>
          </div>

          <!-- 订单统计 -->
          <div class="stats-bar">
            <el-statistic title="总订单数" :value="pagination.total" />
            <el-statistic title="待处理" :value="stats.pending" />
            <el-statistic title="已完成" :value="stats.completed" />
          </div>

          <!-- 订单列表 -->
          <div class="order-list">
            <el-empty v-if="!loading && orders.length === 0" description="暂无订单" />

            <div
              v-for="order in orders"
              :key="order.id"
              class="order-item"
            >
              <!-- 订单头部 -->
              <div class="order-header">
                <div class="order-info">
                  <el-text type="info">订单号：{{ order.order_no }}</el-text>
                  <el-divider direction="vertical" />
                  <el-text type="info">用户：{{ order.username }}</el-text>
                  <el-divider direction="vertical" />
                  <el-text type="info">下单时间：{{ formatDate(order.created_at) }}</el-text>
                </div>
                <div class="order-status">
                  <el-select
                    :model-value="order.status"
                    size="small"
                    @change="(val) => handleStatusChange(order, val)"
                  >
                    <el-option label="待处理" value="pending" />
                    <el-option label="处理中" value="processing" />
                    <el-option label="已发货" value="shipped" />
                    <el-option label="已完成" value="completed" />
                    <el-option label="已取消" value="cancelled" />
                  </el-select>
                </div>
              </div>

              <!-- 订单商品列表 -->
              <div class="order-products">
                <div
                  v-for="item in order.items"
                  :key="item.id"
                  class="product-item"
                >
                  <div class="product-info">
                    <h4>{{ item.product_name }}</h4>
                    <el-text type="info">数量：{{ item.quantity }}</el-text>
                    <el-text type="info">单价：{{ item.points }} 积分</el-text>
                  </div>
                  <div class="product-subtotal">
                    <el-text type="danger">
                      小计：{{ item.subtotal_points }} 积分
                    </el-text>
                  </div>
                </div>
              </div>

              <!-- 订单收货信息 -->
              <div class="order-address">
                <el-icon><Location /></el-icon>
                <span>
                  {{ order.receiver_name }}
                  {{ order.phone }}
                </span>
              </div>

              <!-- 订单底部 -->
              <div class="order-footer">
                <div class="order-remark" v-if="order.remark">
                  <el-text type="info">备注：{{ order.remark }}</el-text>
                </div>
                <div class="order-total">
                  <el-text type="danger" size="large">
                    <strong>总计：{{ order.total_points }} 积分</strong>
                  </el-text>
                  <el-button
                    size="small"
                    @click="handleViewDetail(order)"
                  >
                    查看详情
                  </el-button>
                </div>
              </div>
            </div>
          </div>

          <!-- 分页 -->
          <el-pagination
            v-if="pagination.total > 0"
            v-model:current-page="pagination.page"
            v-model:page-size="pagination.limit"
            :total="pagination.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadOrders"
            @current-change="loadOrders"
            style="margin-top: 20px; justify-content: flex-end"
          />
        </el-card>
      </el-main>
    </el-container>

    <!-- 订单详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      title="订单详情"
      width="700px"
    >
      <div v-if="currentOrder" class="order-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="订单号">
            {{ currentOrder.order_no }}
          </el-descriptions-item>
          <el-descriptions-item label="订单状态">
            <el-tag :type="getStatusType(currentOrder.status)">
              {{ getStatusText(currentOrder.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="下单时间">
            {{ formatDate(currentOrder.created_at) }}
          </el-descriptions-item>
          <el-descriptions-item label="总积分">
            <el-text type="danger">{{ currentOrder.total_points }} 积分</el-text>
          </el-descriptions-item>
          <el-descriptions-item label="用户名">
            {{ currentOrder.username }}
          </el-descriptions-item>
          <el-descriptions-item label="收货人">
            {{ currentOrder.receiver_name }}
          </el-descriptions-item>
          <el-descriptions-item label="联系电话" :span="2">
            {{ currentOrder.phone }}
          </el-descriptions-item>
          <el-descriptions-item label="备注" :span="2">
            {{ currentOrder.remark || '无' }}
          </el-descriptions-item>
        </el-descriptions>

        <el-divider />

        <h4>商品清单</h4>
        <div class="detail-products">
          <div
            v-for="item in currentOrder.items"
            :key="item.id"
            class="detail-product-item"
          >
            <el-text>{{ item.product_name }}</el-text>
            <el-text>× {{ item.quantity }}</el-text>
            <el-text type="danger">{{ item.subtotal_points }} 积分</el-text>
          </div>
        </div>
      </div>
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
  Search,
  Location
} from '@element-plus/icons-vue'
import { getAllOrders, updateOrderStatus } from '@/api/order'

const router = useRouter()
const authStore = useAuthStore()

// 数据
const orders = ref([])
const loading = ref(false)
const pagination = reactive({
  page: 1,
  limit: 20,
  total: 0
})

const queryParams = reactive({
  order_no: '',
  status: ''
})

// 统计数据
const stats = reactive({
  pending: 0,
  completed: 0,
  total: 0
})

// 订单详情
const detailVisible = ref(false)
const currentOrder = ref(null)

// 订单状态映射
const statusMap = {
  pending: '待处理',
  processing: '处理中',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消'
}

const statusTypeMap = {
  pending: 'warning',
  processing: 'primary',
  shipped: 'info',
  completed: 'success',
  cancelled: 'danger'
}

// 获取订单状态文本
const getStatusText = (status) => {
  return statusMap[status] || status
}

// 获取订单状态类型
const getStatusType = (status) => {
  return statusTypeMap[status] || 'info'
}

// 加载订单列表
const loadOrders = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      limit: pagination.limit
    }

    if (queryParams.order_no) {
      params.order_no = queryParams.order_no
    }

    if (queryParams.status) {
      params.status = queryParams.status
    }

    const res = await getAllOrders(params)
    orders.value = res.data.orders
    pagination.total = res.data.total

    // 计算统计数据
    stats.total = res.data.total
    stats.pending = res.data.orders.filter(o => o.status === 'pending').length
    stats.completed = res.data.orders.filter(o => o.status === 'completed').length
  } catch (error) {
    console.error('获取订单列表失败:', error)
    ElMessage.error('获取订单列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  pagination.page = 1
  loadOrders()
}

// 重置
const handleReset = () => {
  queryParams.order_no = ''
  queryParams.status = ''
  pagination.page = 1
  loadOrders()
}

// 更新订单状态
const handleStatusChange = async (order, newStatus) => {
  const statusText = getStatusText(newStatus)

  try {
    await ElMessageBox.confirm(
      `确定要将订单 "${order.order_no}" 状态更改为"${statusText}"吗？`,
      '确认更改',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await updateOrderStatus(order.id, newStatus)
    ElMessage.success('订单状态已更新')

    // 更新本地状态
    order.status = newStatus
    // 重新加载统计数据
    loadOrders()
  } catch (error) {
    // 取消操作
  }
}

// 查看订单详情
const handleViewDetail = (order) => {
  currentOrder.value = order
  detailVisible.value = true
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
  loadOrders()
})
</script>

<style scoped>
.order-manage {
  height: 100vh;
  background-color: #f5f5f5;
  overflow-y: scroll;
}

.order-manage .el-container {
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

.order-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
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
  justify-content: flex-end;
}

.order-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.order-item {
  background-color: #fff;
  border-radius: 4px;
  border: 1px solid #eee;
  padding: 15px;
  transition: all 0.3s;
}

.order-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid #eee;
}

.order-info {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.order-products {
  padding: 15px 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.product-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background-color: #fafafa;
  border-radius: 4px;
}

.product-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.product-info h4 {
  margin: 0;
  font-size: 14px;
  color: #303133;
}

.order-address {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background-color: #f9f9f9;
  border-radius: 4px;
  color: #606266;
  font-size: 14px;
}

.order-footer {
  display: flex;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid #eee;
  gap: 20px;
}

.order-remark {
  flex: 1;
}

.order-total {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-left: auto;
}

.order-total .el-text {
  width: 200px;
  text-align: right;
  display: inline-block;
}

/* 订单详情对话框 */
.order-detail {
  padding: 10px 0;
}

.detail-products {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 15px;
}

.detail-product-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background-color: #fafafa;
  border-radius: 4px;
}

@media (max-width: 768px) {
  .filter-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .order-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .order-footer {
    flex-direction: column;
    align-items: stretch;
    gap: 15px;
  }

  .product-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
}
</style>
