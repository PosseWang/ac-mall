<template>
  <div class="cart-page">
    <div>
      <!-- 顶部导航栏 -->
      <el-header class="header">
        <div class="header-content">
          <div class="logo" @click="router.push('/')">
            <el-icon :size="24"><ShoppingBag /></el-icon>
            <span>企业福利商城</span>
          </div>
          <div class="nav-menu">
            <el-button text @click="router.push('/user/products')">商品列表</el-button>
            <el-button text @click="router.push('/user/cart')">
              购物车
              <el-badge :value="cartStore.itemCount" :hidden="cartStore.itemCount === 0" />
            </el-button>
            <el-button text type="primary" @click="router.push('/user/orders')">我的订单</el-button>
            <el-button text @click="router.push('/user/profile')">个人中心</el-button>
            <span class="username-display">{{ authStore.user?.username }}</span>
            <el-button type="danger" size="small" @click="handleLogout">退出登录</el-button>
          </div>
        </div>
      </el-header>

      <!-- 主体内容 -->
      <el-main class="main">
        <!-- 购物车内容卡片 -->
        <div class="card cart-content-card">
          <div class="card-header">
            <span class="card-title">购物车</span>
          </div>
          <div class="card-body">
            <!-- 空购物车 -->
            <div v-if="!cartStore.loading && cartStore.items.length === 0" class="empty-cart">
              <el-empty description="购物车是空的">
                <el-button type="primary" @click="router.push('/user/products')">去逛逛</el-button>
              </el-empty>
            </div>

            <!-- 购物车列表 -->
            <template v-else>
              <!-- 头部操作栏 -->
              <div class="cart-header">
                <div class="header-left">
                  <el-checkbox v-model="selectAll" @change="handleSelectAll">全选</el-checkbox>
                  <span class="info-text">已选择 {{ selectedItems.length }} 件商品</span>
                </div>
                <div class="header-right">
                  <el-button type="danger" :disabled="selectedItems.length === 0" @click="handleBatchDelete">
                    <el-icon><Delete /></el-icon>
                    批量删除
                  </el-button>
                  <el-button type="warning" :disabled="cartStore.items.length === 0" @click="handleClearCart">
                    <el-icon><Delete /></el-icon>
                    清空购物车
                  </el-button>
                </div>
              </div>

              <!-- 购物车商品列表 -->
              <div class="cart-items">
                <div
                  v-for="item in cartStore.items"
                  :key="item.id"
                  class="cart-item"
                  :class="{ 'item-disabled': !item.is_available || !item.is_stock_enough }"
                >
                  <el-checkbox v-model="item.selected" @change="updateSelection" />

                  <div class="item-image">
                    <el-image
                      :src="item.image_url || '/placeholder.png'"
                      fit="cover"
                      style="width: 100px; height: 100px;"
                    >
                      <template #error>
                        <div class="image-slot">
                          <el-icon :size="40"><Picture /></el-icon>
                        </div>
                      </template>
                    </el-image>
                  </div>

                  <div class="item-info">
                    <h3 class="item-name">{{ item.product_name }}</h3>
                    <span class="item-points-text">{{ item.points }} 积分</span>
                    <el-tag v-if="!item.is_available" type="danger" size="small">商品已下架</el-tag>
                    <el-tag v-else-if="!item.is_stock_enough" type="warning" size="small">库存不足</el-tag>
                  </div>

                  <div class="item-quantity">
                    <el-input-number
                      v-model="item.quantity"
                      :min="1"
                      :max="item.stock"
                      :disabled="!item.is_available || item.stock === 0"
                      @change="(val) => handleQuantityChange(item, val)"
                    />
                    <span v-if="!item.is_stock_enough" class="stock-warning-text">
                      库存仅剩 {{ item.stock }} 件
                    </span>
                  </div>

                  <div class="item-subtotal">
                    <span class="subtotal-text">小计：{{ item.subtotal }} 积分</span>
                  </div>

                  <div class="item-actions">
                    <el-button type="danger" link @click="handleDelete(item)">
                      <el-icon><Delete /></el-icon>
                      删除
                    </el-button>
                  </div>
                </div>
              </div>

              <!-- 底部结算栏 -->
              <div class="cart-footer">
                <div class="footer-left">
                  <span>已选商品</span>
                  <span class="selected-count-text">
                    <strong>{{ selectedItems.length }}</strong> 件
                  </span>
                  <el-divider direction="vertical" />
                  <span>合计：</span>
                  <span class="total-points-text">
                    <strong>{{ selectedTotalPoints }}</strong> 积分
                  </span>
                </div>
                <div class="footer-right">
                  <el-button type="primary" size="large" :disabled="availableSelectedItems.length === 0" @click="handleCheckout">
                    <el-icon><ShoppingCart /></el-icon>
                    去结算
                  </el-button>
                </div>
              </div>
            </template>
          </div>
        </div>

        <!-- 余额不足提示 -->
        <div v-if="selectedTotalPoints > authStore.user?.points" class="alert-box alert-error">
          <span>积分不足</span>
          <span>您的积分余额为 {{ authStore.user?.points }}，当前需要 {{ selectedTotalPoints }} 积分</span>
        </div>
      </el-main>
    </div>

    <!-- 地址选择对话框 -->
    <el-dialog
      v-model="addressDialogVisible"
      title="选择收货地址"
      width="600px"
    >
      <div class="address-list">
        <el-radio-group v-model="selectedAddress" class="address-group">
          <div
            v-for="addr in addresses"
            :key="addr.id"
            class="address-item"
          >
            <el-radio :value="addr.id" class="address-radio">
              <div class="address-content">
                <div class="address-header">
                  <span class="address-name">{{ addr.receiver_name }}</span>
                  <span class="info-text">{{ addr.phone }}</span>
                  <el-tag v-if="addr.is_default" type="warning" size="small">默认</el-tag>
                </div>
                <div class="address-detail">
                  <el-icon><Location /></el-icon>
                  <span>{{ addr.province }}{{ addr.city }}{{ addr.district }}{{ addr.detail }}</span>
                </div>
              </div>
            </el-radio>
          </div>
        </el-radio-group>
      </div>

      <div class="address-summary">
        <span>商品数量：{{ availableSelectedItems.length }} 件</span>
        <span class="total-points-text">
          合计：<strong>{{ selectedTotalPoints }}</strong> 积分
        </span>
      </div>

      <template #footer>
        <el-button @click="addressDialogVisible = false">取消</el-button>
        <el-button
          v-if="addresses.length > 0"
          type="primary"
          :disabled="!selectedAddress"
          @click="confirmOrder"
        >
          确认下单
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useOrderStore } from '@/stores/order'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ShoppingBag,
  Delete,
  Picture,
  ShoppingCart,
  Location
} from '@element-plus/icons-vue'
import { getAddresses } from '@/api/address'

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const orderStore = useOrderStore()

// 地址相关
const addresses = ref([])
const selectedAddress = ref(null)
const addressDialogVisible = ref(false)

// 全选状态
const selectAll = ref(false)

// 已选择的商品
const selectedItems = computed(() => {
  return cartStore.items.filter(item => item.selected)
})

// 可选择的商品（库存充足且商品有效）
const availableSelectedItems = computed(() => {
  return selectedItems.value.filter(item => item.is_available && item.is_stock_enough)
})

// 已选商品总积分
const selectedTotalPoints = computed(() => {
  return availableSelectedItems.value.reduce((sum, item) => sum + item.subtotal, 0)
})

// 全选/取消全选
const handleSelectAll = (checked) => {
  cartStore.items.forEach(item => {
    // 只能选择可用商品
    if (item.is_available && item.is_stock_enough) {
      item.selected = checked
    }
  })
}

// 更新选择状态
const updateSelection = () => {
  const availableCount = cartStore.items.filter(item => item.is_available && item.is_stock_enough).length
  const selectedCount = availableSelectedItems.value.length
  selectAll.value = availableCount > 0 && selectedCount === availableCount
}

// 修改数量
const handleQuantityChange = async (item, value) => {
  const success = await cartStore.updateItem(item.id, value)
  if (!success) {
    // 恢复原值
    item.quantity = item.quantity
  }
}

// 删除单个商品
const handleDelete = async (item) => {
  try {
    await ElMessageBox.confirm('确定要删除该商品吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await cartStore.removeItem(item.id)
  } catch (error) {
    // 取消删除
  }
}

// 批量删除
const handleBatchDelete = async () => {
  if (selectedItems.value.length === 0) {
    ElMessage.warning('请先选择要删除的商品')
    return
  }

  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${selectedItems.value.length} 件商品吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const ids = selectedItems.value.map(item => item.id)
    await cartStore.batchRemoveItems(ids)
    selectAll.value = false
  } catch (error) {
    // 取消删除
  }
}

// 清空购物车
const handleClearCart = async () => {
  try {
    await ElMessageBox.confirm('确定要清空购物车吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await cartStore.clear()
    selectAll.value = false
  } catch (error) {
    // 取消清空
  }
}

// 结算
const handleCheckout = async () => {
  if (availableSelectedItems.value.length === 0) {
    ElMessage.warning('请选择要结算的商品')
    return
  }

  if (selectedTotalPoints.value > authStore.user?.points) {
    ElMessage.error('积分不足，无法结算')
    return
  }

  // 加载收货地址
  await loadAddresses()

  if (addresses.value.length === 0) {
    ElMessage.warning('请先添加收货地址')
    return
  }

  // 自动选择默认地址
  const defaultAddr = addresses.value.find(a => a.is_default)
  if (defaultAddr) {
    selectedAddress.value = defaultAddr.id
  } else {
    selectedAddress.value = addresses.value[0].id
  }

  // 显示地址选择对话框
  addressDialogVisible.value = true
}

// 加载收货地址
const loadAddresses = async () => {
  try {
    const res = await getAddresses()
    addresses.value = res.data
  } catch (error) {
    console.error('加载收货地址失败:', error)
  }
}

// 确认下单
const confirmOrder = async () => {
  if (!selectedAddress.value) {
    ElMessage.warning('请选择收货地址')
    return
  }

  try {
    // 构建订单数据
    const orderData = {
      address_id: selectedAddress.value,
      items: availableSelectedItems.value.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        cart_item_id: item.id
      })),
      remark: ''
    }

    // 创建订单
    await orderStore.create(orderData)

    // 关闭对话框
    addressDialogVisible.value = false

    // 刷新用户信息（积分已扣除）
    await authStore.refreshUser()

    // 跳转到订单页面
    router.push('/user/orders')
  } catch (error) {
    console.error('创建订单失败:', error)
  }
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
    router.push('/user/login')
  } catch (e) {
    // 取消登出
  }
}

// 初始化
onMounted(async () => {
  await cartStore.fetchCart()
})
</script>

<style scoped>
.cart-page {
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
  margin: 0 auto;
  padding: 0 20px;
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

.nav-menu {
  display: flex;
  align-items: center;
  gap: 30px;
}

.nav-menu .el-button {
  min-width: 80px;
  justify-content: center;
}

.username-display {
  color: #67C23A;
  font-weight: 500;
  font-size: 14px;
  min-width: 80px;
  text-align: center;
}

.main {
  height: calc(100vh - 60px);
  width: 1200px;
  margin: auto auto auto auto;
  display: flex;
  flex-direction: column;
}

/* 通用卡片样式 */
.card {
  background: #ffffff;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 20px;
  border-bottom: 1px solid #ebeef5;
  box-sizing: border-box;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.card-actions {
  display: flex;
  gap: 8px;
}

.card-body {
  padding: 20px;
  height: calc(100% - 57px);
  overflow-y: auto;
}

/* 购物车内容卡片 */
.cart-content-card {
  height: 100%;
  box-sizing: border-box;
}

/* 通用文本样式 */
.info-text {
  font-size: 13px;
  color: #909399;
}

.points-text {
  color: #F56C6C;
  font-weight: 500;
}

.item-points-text {
  font-size: 14px;
  color: #909399;
  font-weight: normal;
}

.subtotal-text {
  color: #F56C6C;
  font-size: 16px;
  font-weight: 500;
}

.selected-count-text {
  color: #F56C6C;
  font-size: 18px;
}

.total-points-text {
  color: #F56C6C;
  font-size: 20px;
}

.stock-warning-text {
  color: #F56C6C;
  font-size: 12px;
}

/* 空购物车 */
.empty-cart {
  width: 100%;
  min-height: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.cart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 0;
  border-bottom: 1px solid #eee;
  margin-bottom: 15px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 15px;
}

.header-right {
  display: flex;
  gap: 10px;
}

.cart-items {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 20px;
}

.cart-item {
  display: grid;
  grid-template-columns: auto 100px 1fr auto auto auto;
  gap: 15px;
  align-items: center;
  padding: 15px;
  background-color: #fff;
  border-radius: 4px;
  border: 1px solid #eee;
  transition: all 0.3s;
}

.cart-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.cart-item.item-disabled {
  opacity: 0.6;
  background-color: #f5f5f5;
}

.image-slot {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #ccc;
  background-color: #f5f5f5;
}

.item-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.item-name {
  font-size: 16px;
  font-weight: bold;
  margin: 0;
  color: #303133;
}

.item-quantity {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.cart-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
  border-top: 1px solid #eee;
}

.footer-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* 提示框样式 */
.alert-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 4px;
  margin-top: 20px;
}

.alert-error {
  background-color: #FEF0F0;
  border: 1px solid #FBC4C4;
  color: #F56C6C;
}

/* 地址选择对话框 */
.address-list {
  max-height: 400px;
  overflow-y: auto;
}

.address-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.address-item {
  padding: 12px;
  border: 1px solid #eee;
  border-radius: 4px;
  transition: all 0.3s;
}

.address-item:hover {
  border-color: #67C23A;
  background-color: #f0f9ff;
}

.address-radio {
  width: 100%;
}

.address-content {
  margin-left: 8px;
  width: 100%;
}

.address-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.address-name {
  font-weight: 600;
  color: #303133;
}

.address-detail {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #606266;
  font-size: 14px;
}

.address-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 0;
  border-top: 1px solid #eee;
  margin-top: 15px;
}

@media (max-width: 768px) {
  .nav-menu {
    flex-wrap: wrap;
    gap: 8px;
  }

  .nav-menu .el-button {
    font-size: 12px;
  }

  .cart-item {
    grid-template-columns: auto 1fr auto;
    grid-template-rows: auto auto auto;
    gap: 10px;
  }

  .item-image {
    grid-row: span 3;
  }

  .item-points,
  .item-subtotal,
  .item-actions {
    grid-column: 3;
  }

  .cart-header {
    flex-direction: column;
    gap: 10px;
    align-items: stretch;
  }

  .header-left,
  .header-right {
    justify-content: center;
  }

  .cart-footer {
    flex-direction: column;
    gap: 15px;
  }
}
</style>
