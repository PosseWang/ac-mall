<template>
  <div class="product-list">
    <el-container>
      <!-- 顶部导航栏 -->
      <el-header class="header">
        <div class="header-content">
          <div class="logo" @click="router.push('/')">
            <el-icon :size="24"><ShoppingBag /></el-icon>
            <span>企业福利商城</span>
          </div>
          <div class="nav-menu">
            <el-button text type="primary" @click="router.push('/user/products')">商品列表</el-button>
            <el-button text @click="router.push('/user/cart')">
              购物车
              <el-badge :value="cartStore.itemCount" :hidden="cartStore.itemCount === 0" />
            </el-button>
            <el-button text @click="router.push('/user/orders')">我的订单</el-button>
            <el-button text @click="router.push('/user/profile')">个人中心</el-button>
            <span class="username-display">{{ authStore.user?.username }}</span>
            <el-button type="danger" size="small" @click="handleLogout">退出登录</el-button>
          </div>
        </div>
      </el-header>

      <!-- 主体内容 -->
      <el-main class="main">
        <!-- 搜索和筛选 -->
        <el-card class="filter-card">
          <div class="filter-bar">
            <el-input
              v-model="queryParams.search"
              placeholder="搜索商品"
              style="width: 300px"
              clearable
              @keyup.enter="handleSearch"
              @clear="handleSearch"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
            
            <el-select 
              v-model="queryParams.category" 
              placeholder="全部分类" 
              clearable
              style="width: 150px"
              @change="handleSearch"
            >
              <el-option
                v-for="cat in categories"
                :key="cat.id"
                :label="cat.name"
                :value="cat.id"
              />
            </el-select>
            
            <el-select 
              v-model="queryParams.sort" 
              placeholder="排序方式"
              style="width: 150px"
              @change="handleSearch"
            >
              <el-option label="最新上架" value="created_at_desc" />
              <el-option label="积分从低到高" value="points_asc" />
              <el-option label="积分从高到低" value="points_desc" />
              <el-option label="销量最高" value="sales_desc" />
            </el-select>
            
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
          </div>
        </el-card>

        <!-- 商品列表 -->
        <div v-loading="loading" class="product-grid">
          <el-empty v-if="!loading && products.length === 0" description="暂无商品" />
          
          <el-card 
            v-for="product in products" 
            :key="product.id"
            class="product-card"
            shadow="hover"
            @click="handleViewDetail(product)"
          >
            <div class="product-image">
              <el-image
                :src="product.image_url || '/placeholder.png'"
                fit="cover"
                style="width: 100%; height: 100%;"
              >
                <template #error>
                  <div class="image-slot">
                    <el-icon :size="50"><Picture /></el-icon>
                  </div>
                </template>
              </el-image>
              <el-tag
                v-if="product.stock <= 0"
                class="stock-tag"
                type="danger"
                effect="dark"
              >
                已售罄
              </el-tag>
              <el-button
                class="favorite-btn"
                :type="favoriteStore.isFavorite(product.id) ? 'warning' : 'default'"
                :icon="favoriteStore.isFavorite(product.id) ? StarFilled : Star"
                circle
                @click.stop="handleToggleFavorite(product)"
              />
            </div>
            
            <div class="product-info">
              <h3 class="product-name">{{ product.name }}</h3>
              <p class="product-desc">{{ product.description }}</p>
              
              <div class="product-footer">
                <div class="product-points">
                  <el-icon color="#F56C6C"><Coin /></el-icon>
                  <span class="points-value">{{ product.points }}</span>
                  <span class="points-text">积分</span>
                </div>

                <div class="product-meta">
                  <el-text type="info" size="small">销量：{{ product.sales }}</el-text>
                  <el-text
                    :type="product.stock > 0 ? 'success' : 'danger'"
                    size="small"
                  >
                    库存：{{ product.stock }}
                  </el-text>
                </div>
              </div>

              <div class="product-actions">
                <el-button
                  type="success"
                  style="flex: 1"
                  :disabled="product.stock <= 0"
                  @click.stop="handleAddToCart(product)"
                >
                  <el-icon><ShoppingCart /></el-icon>
                  加入购物车
                </el-button>
                <el-button
                  type="primary"
                  style="flex: 1"
                  :disabled="product.stock <= 0 || product.points > authStore.user?.points"
                  @click.stop="handleExchange(product)"
                >
                  {{ product.stock <= 0 ? '已售罄' : (product.points > authStore.user?.points ? '积分不足' : '立即兑换') }}
                </el-button>
              </div>
            </div>
          </el-card>
        </div>

        <!-- 分页 -->
        <el-pagination
          v-if="total > 0"
          v-model:current-page="queryParams.page"
          v-model:page-size="queryParams.limit"
          :total="total"
          :page-sizes="[12, 24, 48]"
          layout="total, sizes, prev, pager, next"
          @size-change="loadProducts"
          @current-change="loadProducts"
          style="margin-top: 30px; justify-content: center"
        />
      </el-main>
    </el-container>

    <!-- 商品详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      :title="currentProduct?.name"
      width="750px"
      class="product-detail-dialog"
    >
      <div v-if="currentProduct" class="product-detail">
        <!-- 第一层：左边商品图，右边商品名称、积分、详细信息、商品描述 -->
        <div class="detail-layer-1">
          <div class="layer-left">
            <el-image
              :src="currentProduct.image_url || '/placeholder.png'"
              fit="cover"
            >
              <template #error>
                <div class="image-slot-large">
                  <el-icon :size="100"><Picture /></el-icon>
                </div>
              </template>
            </el-image>
          </div>
          <div class="layer-right">
            <h2>{{ currentProduct.name }}</h2>

            <div class="detail-points">
              <el-icon :size="22" color="#F56C6C"><Coin /></el-icon>
              <span class="points-large">{{ currentProduct.points }}</span>
              <span>积分</span>
            </div>

            <el-descriptions class="detail-info" :column="2" border size="small">
              <el-descriptions-item label="分类">
                {{ currentProduct.category_name }}
              </el-descriptions-item>
              <el-descriptions-item label="库存">
                <el-text :type="currentProduct.stock > 0 ? 'success' : 'danger'">
                  {{ currentProduct.stock }}
                </el-text>
              </el-descriptions-item>
              <el-descriptions-item label="已售">
                {{ currentProduct.sales }}
              </el-descriptions-item>
              <el-descriptions-item label="评分">
                <el-rate
                  v-model="currentProduct.rating"
                  disabled
                  show-score
                  score-template="{value}分"
                  size="small"
                />
              </el-descriptions-item>
            </el-descriptions>

            <div class="detail-description">
              <h4>商品描述</h4>
              <p>{{ currentProduct.description }}</p>
            </div>
          </div>
        </div>

        <!-- 第二层：商品评价 -->
        <div class="detail-layer-2">
          <div class="detail-reviews">
            <div class="review-header">
              <div class="rating-display">
                <span class="review-count">{{ currentProduct.review_count || 0 }}条评价</span>
              </div>
              <el-button type="primary" size="small" @click="showReviewDialog">
                <el-icon><Star /></el-icon>
                写评价
              </el-button>
            </div>

            <div v-loading="reviewsLoading" class="reviews-list">
              <el-empty v-if="!reviewsLoading && reviews.length === 0" description="暂无评价" />
              <div v-for="review in reviews" :key="review.id" class="review-item">
                <div class="review-item-header">
                  <div class="reviewer-info">
                    <span class="reviewer-name">{{ review.username }}</span>
                    <el-rate v-model="review.rating" disabled size="small" />
                  </div>
                  <span class="review-date">{{ formatDate(review.created_at) }}</span>
                </div>
                <p class="review-content">{{ review.content }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- 第三层：两个按钮 -->
        <div class="detail-layer-3">
          <el-button
            type="success"
            size="large"
            :disabled="currentProduct.stock <= 0"
            @click="handleAddToCart(currentProduct)"
          >
            <el-icon><ShoppingCart /></el-icon>
            加入购物车
          </el-button>
          <el-button
            type="primary"
            size="large"
            :disabled="currentProduct.stock <= 0 || currentProduct.points > authStore.user?.points"
            @click="handleExchange(currentProduct)"
          >
            {{ currentProduct.stock <= 0 ? '已售罄' : (currentProduct.points > authStore.user?.points ? '积分不足' : '立即兑换') }}
          </el-button>
        </div>
      </div>
    </el-dialog>

    <!-- 写评价对话框 -->
    <el-dialog
      v-model="reviewDialogVisible"
      title="商品评价"
      width="500px"
    >
      <el-form :model="reviewForm" :rules="reviewRules" ref="reviewFormRef" label-width="80px">
        <el-form-item label="评分" prop="rating">
          <el-rate v-model="reviewForm.rating" allow-half />
        </el-form-item>
        <el-form-item label="评价内容" prop="content">
          <el-input
            v-model="reviewForm.content"
            type="textarea"
            :rows="4"
            placeholder="请输入您的评价内容"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reviewDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitReview" :loading="reviewSubmitting">
          提交评价
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useFavoriteStore } from '@/stores/favorite'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ShoppingBag,
  Coin,
  Search,
  Picture,
  ShoppingCart,
  Star,
  StarFilled
} from '@element-plus/icons-vue'
import { getProducts } from '@/api/product'
import { getCategories } from '@/api/category'
import { getReviews, createReview } from '@/api/review'

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const favoriteStore = useFavoriteStore()

// 数据
const products = ref([])
const categories = ref([])
const loading = ref(false)
const total = ref(0)

// 查询参数
const queryParams = reactive({
  page: 1,
  limit: 12,
  category: '',
  search: '',
  sort: 'created_at_desc', // 排序方式：字段_方向
  status: 'active' // 只显示已上架商品
})

// 商品详情
const detailVisible = ref(false)
const currentProduct = ref(null)

// 加载商品列表
const loadProducts = async () => {
  loading.value = true
  try {
    const params = { ...queryParams }

    // 解析排序参数：格式为 "字段_方向"
    if (params.sort) {
      const [sortField, sortOrder] = params.sort.split('_')
      params.sort = sortField
      params.order = sortOrder || 'desc'
    }

    const res = await getProducts(params)
    products.value = res.data.products
    total.value = res.data.total
  } catch (error) {
    ElMessage.error('加载商品列表失败')
  } finally {
    loading.value = false
  }
}

// 加载分类
const loadCategories = async () => {
  try {
    const res = await getCategories()
    categories.value = res.data
  } catch (error) {
    console.error('加载分类失败:', error)
  }
}

// 搜索
const handleSearch = () => {
  queryParams.page = 1
  loadProducts()
}

// 加入购物车
const handleAddToCart = async (product) => {
  if (product.stock <= 0) {
    ElMessage.warning('商品已售罄')
    return
  }

  await cartStore.addCartItem(product.id, 1)
}

// 兑换商品
const handleExchange = async (product) => {
  // 检查库存
  if (product.stock <= 0) {
    ElMessage.warning('商品已售罄')
    return
  }
  
  // 检查积分
  if (product.points > authStore.user?.points) {
    ElMessage.warning('积分不足')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要兑换 "${product.name}" 吗？将消耗 ${product.points} 积分`,
      '确认兑换',
      {
        confirmButtonText: '确定兑换',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    // TODO: 调用兑换API
    ElMessage.info('兑换功能开发中...')
    
  } catch (error) {
    // 取消兑换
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
    router.push('/')
  } catch (e) {
    // 取消登出
  }
}

// 切换收藏状态
const handleToggleFavorite = async (product) => {
  try {
    const isFavorited = await favoriteStore.toggleFavorite(product.id)
    ElMessage.success(isFavorited ? '已添加收藏' : '已取消收藏')
  } catch (error) {
    console.error('操作收藏失败:', error)
    ElMessage.error('操作失败')
  }
}

// 评价相关
const reviews = ref([])
const reviewsLoading = ref(false)
const reviewDialogVisible = ref(false)
const reviewFormRef = ref(null)
const reviewSubmitting = ref(false)

const reviewForm = reactive({
  rating: 5,
  content: ''
})

const reviewRules = {
  rating: [{ required: true, message: '请选择评分', trigger: 'change' }],
  content: [
    { required: true, message: '请输入评价内容', trigger: 'blur' },
    { min: 10, message: '评价内容不能少于10个字符', trigger: 'blur' }
  ]
}

// 加载商品评价
const loadReviews = async (productId) => {
  reviewsLoading.value = true
  try {
    const res = await getReviews(productId)
    reviews.value = res.data.reviews || []
  } catch (error) {
    console.error('加载评价失败:', error)
  } finally {
    reviewsLoading.value = false
  }
}

// 显示评价对话框
const showReviewDialog = () => {
  reviewForm.rating = 5
  reviewForm.content = ''
  reviewDialogVisible.value = true
}

// 提交评价
const handleSubmitReview = async () => {
  if (!reviewFormRef.value) return

  try {
    await reviewFormRef.value.validate()

    reviewSubmitting.value = true
    await createReview(currentProduct.value.id, {
      rating: reviewForm.rating,
      content: reviewForm.content
    })

    ElMessage.success('评价提交成功')
    reviewDialogVisible.value = false

    // 重新加载商品信息和评价
    await Promise.all([
      loadProducts(),
      loadReviews(currentProduct.value.id)
    ])

    // 更新当前商品的评分
    const updatedProduct = products.value.find(p => p.id === currentProduct.value.id)
    if (updatedProduct) {
      currentProduct.value = { ...updatedProduct }
    }
  } catch (error) {
    console.error('提交评价失败:', error)
    if (error !== false) { // 不是表单验证错误
      ElMessage.error(error.response?.data?.message || '提交评价失败')
    }
  } finally {
    reviewSubmitting.value = false
  }
}

// 格式化日期
const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 查看详情
const handleViewDetail = async (product) => {
  currentProduct.value = product
  detailVisible.value = true
  // 加载评价列表
  await loadReviews(product.id)
}

// 初始化
onMounted(() => {
  loadCategories()
  loadProducts()
  cartStore.fetchCart()
  favoriteStore.loadFavorites()
})
</script>

<style scoped>
.product-list {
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
  padding: 20px;
  width: 1200px;
  margin: 0 auto;
}

.filter-card {
  margin-bottom: 20px;
}

.filter-bar {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  min-height: 400px;
}

.product-card {
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  flex-direction: column;
}

.product-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.product-image {
  width: 100%;
  height: 240px;
  position: relative;
  overflow: hidden;
  border-radius: 4px;
  margin-bottom: 15px;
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

.stock-tag {
  position: absolute;
  top: 10px;
  right: 10px;
}

.favorite-btn {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 1;
}

.product-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.product-name {
  font-size: 16px;
  font-weight: bold;
  margin: 0 0 8px 0;
  color: #303133;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  text-overflow: ellipsis;
  min-height: 44px;
}

.product-desc {
  font-size: 14px;
  color: #909399;
  margin: 0 0 15px 0;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  text-overflow: ellipsis;
  min-height: 40px;
}

.product-footer {
  margin-top: auto;
}

.product-points {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 10px;
}

.points-value {
  font-size: 24px;
  font-weight: bold;
  color: #F56C6C;
}

.points-text {
  font-size: 14px;
  color: #909399;
}

.product-meta {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-top: 1px solid #eee;
}

.product-actions {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

/* 商品详情对话框 */
.product-detail {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

/* 通用层样式 */
.detail-layer-1,
.detail-layer-2 {
  display: flex;
  gap: 15px;
}

/* 第一层：左边图片、右边商品信息和描述 */
.detail-layer-1 {
  align-items: stretch;
  height: 240px;
}

.detail-layer-1 .layer-left {
  flex: 0 0 340px;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.detail-layer-1 .layer-left .el-image {
  height: 100% !important;
}

.detail-layer-1 .layer-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
}

.detail-layer-1 .layer-right h2 {
  margin: 0;
  font-size: 18px;
  color: #303133;
  flex: 0 0 auto;
}

.detail-points {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background-color: #FEF0F0;
  border-radius: 6px;
  flex: 0 0 auto;
}

.points-large {
  font-size: 24px;
  font-weight: bold;
  color: #F56C6C;
}

/* 详细信息区域 - 能够扩展填充剩余空间 */
.detail-layer-1 .detail-info {
  flex: 1 1 auto;
  overflow-y: auto;
}

/* 第二层：只放评价 */
.detail-layer-2 {
  display: block;
}

/* 第三层：两个按钮 */
.detail-layer-3 {
  display: flex;
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid #eee;
  justify-content: flex-end;
}

.image-slot-large {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #ccc;
  background-color: #f5f5f5;
  border-radius: 4px;
}

/* 商品描述样式（现在在第一层右边的最后） */
.detail-description {
  padding: 12px;
  background-color: #fafafa;
  border-radius: 8px;
  flex: 1 1 auto;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.detail-description h4 {
  font-size: 14px;
  margin: 0 0 8px;
  color: #303133;
  flex: 0 0 auto;
}

.detail-description p {
  font-size: 13px;
  line-height: 1.6;
  color: #606266;
  margin: 0;
  flex: 1 1 auto;
  overflow-y: auto;
}

/* 评价区域样式（第二层全宽） */
.detail-reviews {
  padding: 12px;
  background-color: #fafafa;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
}

.review-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #eee;
  flex: 0 0 auto;
}

.rating-display {
  display: flex;
  align-items: center;
  gap: 8px;
}

.review-count {
  font-size: 13px;
  color: #909399;
}

.reviews-list {
  max-height: 120px;
  overflow-y: auto;
}

/* 空状态样式 */
.reviews-list :deep(.el-empty) {
  padding: 5px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.reviews-list :deep(.el-empty__image) {
  width: 40px;
  height: 40px;
}

.reviews-list :deep(.el-empty__description) {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
}

.review-item {
  padding: 10px;
  border: 1px solid #eee;
  border-radius: 6px;
  margin-bottom: 8px;
  background-color: #fff;
}

.review-item:last-child {
  margin-bottom: 0;
}

.review-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.reviewer-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.reviewer-name {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}

.review-date {
  font-size: 12px;
  color: #909399;
}

.review-content {
  font-size: 13px;
  color: #606266;
  line-height: 1.5;
  margin: 0;
}

@media (max-width: 768px) {
  .detail-layer-1 {
    flex-direction: column;
  }

  .detail-layer-1 .layer-left {
    flex: none;
  }

  .product-grid {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  }
}
</style>
