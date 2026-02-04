<template>
  <div class="order-page">
    <el-container>
      <!-- 顶部导航栏 -->
      <el-header class="header">
        <div class="header-content">
          <div class="logo">
            <el-icon :size="24"><ShoppingBag /></el-icon>
            <span>企业福利商城</span>
          </div>
          <div class="user-info">
            <el-text>用户：{{ authStore.user?.username }}</el-text>
            <el-tag type="warning" effect="dark">
              <el-icon><Coin /></el-icon>
              积分：{{ authStore.user?.points }}
            </el-tag>
            <el-badge :value="cartStore.itemCount" :hidden="cartStore.itemCount === 0" type="danger">
              <el-button @click="router.push('/user/cart')">
                <el-icon><ShoppingCart /></el-icon>
                购物车
              </el-button>
            </el-badge>
            <el-button @click="router.push('/user/products')">商品列表</el-button>
            <el-button @click="router.push('/user/profile')">个人中心</el-button>
            <el-button type="danger" size="small" @click="handleLogout">
              退出登录
            </el-button>
          </div>
        </div>
      </el-header>

      <!-- 主体内容 -->
      <el-main class="main">
        <el-card v-loading="orderStore.loading">
          <!-- 订单筛选 -->
          <div class="filter-bar">
            <el-radio-group v-model="statusFilter" @change="handleFilterChange">
              <el-radio-button label="">全部订单</el-radio-button>
              <el-radio-button label="pending">待处理</el-radio-button>
              <el-radio-button label="processing">处理中</el-radio-button>
              <el-radio-button label="shipped">已发货</el-radio-button>
              <el-radio-button label="completed">已完成</el-radio-button>
              <el-radio-button label="cancelled">已取消</el-radio-button>
            </el-radio-group>
          </div>

          <!-- 订单列表 -->
          <div class="order-list">
            <el-empty v-if="!orderStore.loading && orderStore.orders.length === 0" description="暂无订单" />

            <div
              v-for="order in orderStore.orders"
              :key="order.id"
              class="order-item"
            >
              <!-- 订单头部 -->
              <div class="order-header">
                <div class="order-info">
                  <el-text type="info">订单号：{{ order.order_no }}</el-text>
                  <el-divider direction="vertical" />
                  <el-text type="info">下单时间：{{ formatDate(order.created_at) }}</el-text>
                </div>
                <div class="order-status">
                  <el-tag :type="orderStore.getStatusType(order.status)">
                    {{ orderStore.getStatusText(order.status) }}
                  </el-tag>
                </div>
              </div>

              <!-- 订单商品列表 -->
              <div class="order-products">
                <div
                  v-for="item in order.items"
                  :key="item.id"
                  class="product-item"
                >
                  <div class="product-image">
                    <el-image
                      :src="item.product_image || '/placeholder.png'"
                      fit="cover"
                      style="width: 80px; height: 80px;"
                    >
                      <template #error>
                        <div class="image-slot">
                          <el-icon :size="30"><Picture /></el-icon>
                        </div>
                      </template>
                    </el-image>
                  </div>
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
                  {{ order.province }}{{ order.city }}{{ order.district }}{{ order.address_detail }}
                </span>
              </div>

              <!-- 订单底部 -->
              <div class="order-footer">
                <div class="order-remark" v-if="order.remark">
                  <el-text type="info">备注：{{ order.remark }}</el-text>
                </div>
                <div class="order-actions">
                  <el-text type="danger" size="large">
                    <strong>总计：{{ order.total_points }} 积分</strong>
                  </el-text>
                  <el-button
                    v-if="order.status === 'pending'"
                    type="danger"
                    size="small"
                    @click="handleCancelOrder(order)"
                  >
                    取消订单
                  </el-button>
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
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next"
            @size-change="loadOrders"
            @current-change="loadOrders"
            style="margin-top: 30px; justify-content: center"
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
            <el-tag :type="orderStore.getStatusType(currentOrder.status)">
              {{ orderStore.getStatusText(currentOrder.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="下单时间">
            {{ formatDate(currentOrder.created_at) }}
          </el-descriptions-item>
          <el-descriptions-item label="总积分">
            <el-text type="danger">{{ currentOrder.total_points }} 积分</el-text>
          </el-descriptions-item>
          <el-descriptions-item label="收货人" :span="2">
            {{ currentOrder.receiver_name }}
          </el-descriptions-item>
          <el-descriptions-item label="联系电话" :span="2">
            {{ currentOrder.phone }}
          </el-descriptions-item>
          <el-descriptions-item label="收货地址" :span="2">
            {{ currentOrder.province }}{{ currentOrder.city }}{{ currentOrder.district }}{{ currentOrder.address_detail }}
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
import { useCartStore } from '@/stores/cart'
import { useOrderStore } from '@/stores/order'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ShoppingBag,
  Coin,
  Back,
  ShoppingCart,
  Picture,
  Location
} from '@element-plus/icons-vue'

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const orderStore = useOrderStore()

// 状态筛选
const statusFilter = ref('')

// 分页信息
const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

// 订单详情
const detailVisible = ref(false)
const currentOrder = ref(null)

// 加载订单列表
const loadOrders = async () => {
  const params = {
    page: pagination.page,
    limit: pagination.limit
  }

  if (statusFilter.value) {
    params.status = statusFilter.value
  }

  const result = await orderStore.fetchOrders(params)
  if (result) {
    pagination.total = result.total
  }
}

// 筛选条件变化
const handleFilterChange = () => {
  pagination.page = 1
  loadOrders()
}

// 查看订单详情
const handleViewDetail = async (order) => {
  const result = await orderStore.fetchOrderById(order.id)
  if (result) {
    currentOrder.value = result
    detailVisible.value = true
  }
}

// 取消订单
const handleCancelOrder = async (order) => {
  try {
    await ElMessageBox.confirm(
      `确定要取消订单 "${order.order_no}" 吗？取消后将返还积分。`,
      '确认取消',
      {
        confirmButtonText: '确定取消',
        cancelButtonText: '暂不取消',
        type: 'warning'
      }
    )

    await orderStore.cancel(order.id)
    // 刷新订单列表和用户信息
    await loadOrders()
    await authStore.refreshUser()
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
    router.push('/')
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
.order-page {
  min-height: 100vh;
  background-color: #f5f5f5;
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
  color: #409EFF;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.main {
  padding: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

.filter-bar {
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #eee;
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
}

.order-products {
  padding: 15px 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.product-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 10px;
  background-color: #fafafa;
  border-radius: 4px;
}

.product-image {
  flex-shrink: 0;
}

.image-slot {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #ccc;
  background-color: #f5f5f5;
  border-radius: 4px;
}

.product-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.product-info h4 {
  margin: 0;
  font-size: 14px;
  color: #303133;
}

.product-subtotal {
  flex-shrink: 0;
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
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid #eee;
}

.order-actions {
  display: flex;
  align-items: center;
  gap: 15px;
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
  .user-info {
    flex-wrap: wrap;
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

  .order-actions {
    justify-content: space-between;
  }

  .product-item {
    flex-wrap: wrap;
  }
}
</style>
