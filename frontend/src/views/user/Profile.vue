<template>
  <div class="profile-page">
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
            <el-button text @click="router.push('/user/orders')">我的订单</el-button>
            <el-button text type="primary" @click="router.push('/user/profile')">个人中心</el-button>
            <span class="username-display">{{ authStore.user?.username }}</span>
            <el-button type="danger" size="small" @click="handleLogout">退出登录</el-button>
          </div>
        </div>
      </el-header>

      <!-- 主体内容 -->
      <el-main class="main">
        <div class="profile-layout">
          <!-- 左侧菜单 -->
          <aside class="sidebar">
            <div class="card menu-card">
              <div class="a-body">
                <div class="user-info">
                  <el-avatar :size="80" :icon="UserFilled" />
                  <h3>{{ authStore.user?.username }}</h3>
                  <el-text type="info">积分：{{ userInfo.points || 0 }}</el-text>
                </div>
                <el-divider />
                <el-menu
                  :default-active="activeMenu"
                  @select="handleMenuSelect"
                >
                  <el-menu-item index="info">
                    <el-icon><User /></el-icon>
                    <span>个人信息</span>
                  </el-menu-item>
                  <el-menu-item index="points">
                    <el-icon><Coin /></el-icon>
                    <span>积分记录</span>
                  </el-menu-item>
                  <el-menu-item index="password">
                    <el-icon><Lock /></el-icon>
                    <span>修改密码</span>
                  </el-menu-item>
                  <el-menu-item index="address">
                    <el-icon><Location /></el-icon>
                    <span>收货地址</span>
                  </el-menu-item>
                  <el-menu-item index="favorites">
                    <el-icon><StarFilled /></el-icon>
                    <span>我的收藏</span>
                  </el-menu-item>
                </el-menu>
              </div>
            </div>
          </aside>

          <!-- 右侧内容 -->
          <main class="content-area">
            <!-- 固定宽度容器 -->
            <div class="content-wrapper">
              <!-- 个人信息 -->
              <div v-show="activeMenu === 'info'" class="card content-card">
              <div class="card-header">
                <span class="card-title">个人信息</span>
              </div>
              <div class="card-body">
                <div class="form-container">
                  <el-form :model="profileForm" label-width="100px">
                  <el-form-item label="用户名">
                    <el-input :model-value="authStore.user?.username" disabled />
                  </el-form-item>
                  <el-form-item label="邮箱">
                    <el-input v-model="profileForm.email" placeholder="请输入邮箱" />
                  </el-form-item>
                  <el-form-item label="手机号">
                    <el-input v-model="profileForm.phone" placeholder="请输入手机号" />
                  </el-form-item>
                  <el-form-item label="当前积分">
                    <el-text type="success" size="large">{{ userInfo.points || 0 }}</el-text>
                  </el-form-item>
                  <el-form-item label="注册时间">
                    <el-text>{{ formatDate(userInfo.created_at) }}</el-text>
                  </el-form-item>
                  <el-form-item>
                    <el-button type="primary" @click="handleUpdateProfile" :loading="loading">
                      保存修改
                    </el-button>
                  </el-form-item>
                  </el-form>
                </div>
              </div>
            </div>

            <!-- 积分记录 -->
            <div v-show="activeMenu === 'points'" class="card content-card">
              <div class="card-header">
                <span class="card-title">积分记录</span>
              </div>
              <div class="card-body">
                <el-table :data="pointsHistory" v-loading="loading" stripe style="width: 100%">
                  <el-table-column prop="type" label="类型" width="100">
                    <template #default="{ row }">
                      <el-tag :type="getPointsTypeColor(row.type)" size="small">
                        {{ getPointsTypeName(row.type) }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="points" label="积分变化" width="110">
                    <template #default="{ row }">
                      <el-text :type="row.points > 0 ? 'success' : 'danger'">
                        {{ row.points > 0 ? '+' : '' }}{{ row.points }}
                      </el-text>
                    </template>
                  </el-table-column>
                  <el-table-column prop="balance" label="剩余积分" width="110" />
                  <el-table-column prop="source" label="说明" min-width="120" />
                  <el-table-column prop="created_at" label="时间" width="160">
                    <template #default="{ row }">
                      {{ formatDate(row.created_at) }}
                    </template>
                  </el-table-column>
                </el-table>
                <el-pagination
                  v-if="pagination.total > 0"
                  v-model:current-page="pagination.page"
                  v-model:page-size="pagination.limit"
                  :total="pagination.total"
                  :page-sizes="[10, 20, 50]"
                  layout="total, sizes, prev, pager, next"
                  @size-change="loadPointsHistory"
                  @current-change="loadPointsHistory"
                  style="margin-top: 20px; justify-content: center"
                />
              </div>
            </div>

            <!-- 修改密码 -->
            <div v-show="activeMenu === 'password'" class="card content-card">
              <div class="card-header">
                <span class="card-title">修改密码</span>
              </div>
              <div class="card-body">
                <div class="form-container">
                  <el-form :model="passwordForm" :rules="passwordRules" ref="passwordFormRef" label-width="100px">
                  <el-form-item label="旧密码" prop="old_password">
                    <el-input
                      v-model="passwordForm.old_password"
                      type="password"
                      placeholder="请输入旧密码"
                      show-password
                    />
                  </el-form-item>
                  <el-form-item label="新密码" prop="new_password">
                    <el-input
                      v-model="passwordForm.new_password"
                      type="password"
                      placeholder="请输入新密码（至少6位）"
                      show-password
                    />
                  </el-form-item>
                  <el-form-item label="确认密码" prop="confirm_password">
                    <el-input
                      v-model="passwordForm.confirm_password"
                      type="password"
                      placeholder="请再次输入新密码"
                      show-password
                    />
                  </el-form-item>
                  <el-form-item>
                    <el-button type="primary" @click="handleChangePassword" :loading="loading">
                      确认修改
                    </el-button>
                  </el-form-item>
                  </el-form>
                </div>
              </div>
            </div>

            <!-- 收货地址 -->
            <div v-show="activeMenu === 'address'" class="card content-card">
              <div class="card-header">
                <span class="card-title">收货地址</span>
                <div class="card-actions">
                  <el-button type="primary" size="small" @click="showAddressDialog()">
                    添加地址
                  </el-button>
                </div>
              </div>
              <div class="card-body">
                <el-table :data="addresses" v-loading="loading" stripe style="width: 100%">
                  <el-table-column prop="receiver_name" label="收货人" width="100" />
                  <el-table-column prop="phone" label="联系电话" width="130" />
                  <el-table-column label="收货地址" min-width="180">
                    <template #default="{ row }">
                      {{ row.province }} {{ row.city }} {{ row.district }} {{ row.detail }}
                    </template>
                  </el-table-column>
                  <el-table-column label="默认" width="80" align="center">
                    <template #default="{ row }">
                      <el-tag v-if="row.is_default" type="success" size="small">默认</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="160" align="center">
                    <template #default="{ row }">
                      <el-button size="small" @click="showAddressDialog(row)">编辑</el-button>
                      <el-button
                        size="small"
                        type="danger"
                        @click="handleDeleteAddress(row)"
                        :disabled="row.is_default"
                      >
                        删除
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </div>

            <!-- 我的收藏 -->
            <div v-show="activeMenu === 'favorites'" class="card content-card">
              <div class="card-header">
                <span class="card-title">我的收藏</span>
                <div class="card-actions">
                  <el-button type="danger" size="small" @click="handleClearFavorites" :disabled="favorites.length === 0">
                    清空收藏
                  </el-button>
                </div>
              </div>
              <div class="card-body">
                <div v-loading="loading" class="favorites-grid">
                  <el-empty v-if="!loading && favorites.length === 0" description="暂无收藏商品" />
                  <div
                    v-for="item in favorites"
                    :key="item.favorite_id"
                    class="favorite-card"
                  >
                    <div class="favorite-image">
                      <el-image
                        :src="item.image_url || '/placeholder.png'"
                        fit="cover"
                        style="width: 100%; height: 100%;"
                      >
                        <template #error>
                          <div class="image-slot">
                            <el-icon :size="40"><Picture /></el-icon>
                          </div>
                        </template>
                      </el-image>
                    </div>
                    <div class="favorite-info">
                      <h4 class="favorite-name">{{ item.name }}</h4>
                      <div class="favorite-points">
                        <el-icon color="#F56C6C"><Coin /></el-icon>
                        <span>{{ item.points }} 积分</span>
                      </div>
                      <div class="favorite-actions">
                        <el-button size="small" type="primary" @click="router.push('/user/products')">
                          去兑换
                        </el-button>
                        <el-button
                          size="small"
                          type="danger"
                          @click="handleRemoveFavorite(item.id)"
                        >
                          取消收藏
                        </el-button>
                      </div>
                    </div>
                  </div>
                </div>
                <el-pagination
                  v-if="favoritePagination.total > 0"
                  v-model:current-page="favoritePagination.page"
                  v-model:page-size="favoritePagination.limit"
                  :total="favoritePagination.total"
                  :page-sizes="[12, 24, 48]"
                  layout="total, sizes, prev, pager, next"
                  @size-change="loadFavorites"
                  @current-change="loadFavorites"
                  style="margin-top: 20px; justify-content: center"
                />
              </div>
            </div>
            </div>
          </main>
        </div>
      </el-main>
    </div>

    <!-- 地址对话框 -->
    <el-dialog
      v-model="addressDialogVisible"
      :title="addressForm.id ? '编辑地址' : '添加地址'"
      width="500px"
    >
      <el-form :model="addressForm" :rules="addressRules" ref="addressFormRef" label-width="100px">
        <el-form-item label="收货人" prop="receiver_name">
          <el-input v-model="addressForm.receiver_name" placeholder="请输入收货人姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="addressForm.phone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="所在地区" prop="region">
          <el-cascader
            v-model="addressForm.region"
            :options="regionOptions"
            placeholder="请选择地区"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="详细地址" prop="detail">
          <el-input
            v-model="addressForm.detail"
            type="textarea"
            :rows="2"
            placeholder="请输入详细地址"
          />
        </el-form-item>
        <el-form-item label="设为默认">
          <el-switch v-model="addressForm.is_default" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addressDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveAddress">确定</el-button>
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
  UserFilled,
  User,
  Coin,
  Lock,
  Location,
  StarFilled,
  Picture
} from '@element-plus/icons-vue'
import {
  getProfile,
  updateProfile,
  changePassword,
  getPointsHistory,
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress
} from '@/api/user'
import {
  getFavorites,
  removeFavorite,
  clearFavorites
} from '@/api/favorite'

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const favoriteStore = useFavoriteStore()

// 当前菜单
const activeMenu = ref('info')
const loading = ref(false)

// 用户信息
const userInfo = ref({})

// 个人信息表单
const profileForm = reactive({
  email: '',
  phone: ''
})

// 密码表单
const passwordForm = reactive({
  old_password: '',
  new_password: '',
  confirm_password: ''
})

const passwordRules = {
  old_password: [{ required: true, message: '请输入旧密码', trigger: 'blur' }],
  new_password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ],
  confirm_password: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== passwordForm.new_password) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

const passwordFormRef = ref(null)

// 积分历史
const pointsHistory = ref([])
const pagination = reactive({
  page: 1,
  limit: 20,
  total: 0
})

// 收货地址
const addresses = ref([])
const addressDialogVisible = ref(false)
const addressForm = reactive({
  id: null,
  receiver_name: '',
  phone: '',
  region: [],
  province: '',
  city: '',
  district: '',
  detail: '',
  is_default: false
})

const addressRules = {
  receiver_name: [{ required: true, message: '请输入收货人姓名', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  region: [
    {
      type: 'array',
      required: true,
      min: 2,
      message: '请选择地区信息',
      trigger: 'change',
      validator: (_rule, value, callback) => {
        if (!value || value.length < 2) {
          callback(new Error('请选择地区信息'))
        } else {
          callback()
        }
      }
    }
  ],
  detail: [{ required: true, message: '请输入详细地址', trigger: 'blur' }]
}

const addressFormRef = ref(null)

// 收藏列表
const favorites = ref([])
const favoritePagination = reactive({
  page: 1,
  limit: 12,
  total: 0
})

// 地区选项（简化版）
const regionOptions = [
  {
    value: '北京市',
    label: '北京市',
    children: [
      { value: '东城区', label: '东城区' },
      { value: '西城区', label: '西城区' },
      { value: '朝阳区', label: '朝阳区' },
      { value: '海淀区', label: '海淀区' }
    ]
  },
  {
    value: '上海市',
    label: '上海市',
    children: [
      { value: '黄浦区', label: '黄浦区' },
      { value: '徐汇区', label: '徐汇区' },
      { value: '浦东新区', label: '浦东新区' }
    ]
  },
  {
    value: '广东省',
    label: '广东省',
    children: [
      {
        value: '广州市',
        label: '广州市',
        children: [
          { value: '天河区', label: '天河区' },
          { value: '越秀区', label: '越秀区' }
        ]
      },
      {
        value: '深圳市',
        label: '深圳市',
        children: [
          { value: '南山区', label: '南山区' },
          { value: '福田区', label: '福田区' }
        ]
      }
    ]
  }
]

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

const getPointsTypeName = (type) => {
  return pointsTypeMap[type] || type
}

const getPointsTypeColor = (type) => {
  return pointsTypeColorMap[type] || 'info'
}

// 加载用户信息
const loadProfile = async () => {
  try {
    const res = await getProfile()
    if (res?.data) {
      userInfo.value = res.data
      profileForm.email = res.data.email || ''
      profileForm.phone = res.data.phone || ''
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
  }
}

// 更新个人信息
const handleUpdateProfile = async () => {
  loading.value = true
  try {
    await updateProfile(profileForm)
    ElMessage.success('保存成功')
    await loadProfile()
  } catch (error) {
    console.error('更新个人信息失败:', error)
    const errorMsg = (error.response && error.response.data && error.response.data.message) || '保存失败'
    ElMessage.error(errorMsg)
  } finally {
    loading.value = false
  }
}

// 修改密码
const handleChangePassword = async () => {
  await passwordFormRef.value.validate(async (valid) => {
    if (!valid) return

    loading.value = true
    try {
      await changePassword({
        old_password: passwordForm.old_password,
        new_password: passwordForm.new_password
      })
      ElMessage.success('密码修改成功，请重新登录')
      passwordFormRef.value.resetFields()
      await handleLogout()
    } catch (error) {
      console.error('修改密码失败:', error)
      const errorMsg = (error.response && error.response.data && error.response.data.message) || '修改失败'
      ElMessage.error(errorMsg)
    } finally {
      loading.value = false
    }
  })
}

// 加载积分历史
const loadPointsHistory = async () => {
  loading.value = true
  try {
    const res = await getPointsHistory({
      page: pagination.page,
      limit: pagination.limit
    })
    if (res?.data) {
      pointsHistory.value = res.data.history || []
      pagination.total = res.data.pagination?.total || 0
    } else {
      pointsHistory.value = []
      pagination.total = 0
    }
  } catch (error) {
    console.error('获取积分历史失败:', error)
    pointsHistory.value = []
    pagination.total = 0
    ElMessage.error('获取积分历史失败')
  } finally {
    loading.value = false
  }
}

// 加载收货地址
const loadAddresses = async () => {
  loading.value = true
  try {
    const res = await getAddresses()
    addresses.value = res?.data || []
  } catch (error) {
    console.error('获取收货地址失败:', error)
    addresses.value = []
  } finally {
    loading.value = false
  }
}

// 显示地址对话框
const showAddressDialog = (address = null) => {
  if (address) {
    // 判断是2级地区（直辖市）还是3级地区（普通省份）
    // 当 province === city 时，说明是直辖市，只有2级
    let regionArray
    if (address.province === address.city) {
      // 直辖市：2级结构 [北京市, 朝阳区]
      regionArray = [address.province, address.district]
    } else {
      // 普通省份：3级结构 [广东省, 广州市, 天河区]
      regionArray = [address.province, address.city, address.district]
    }

    Object.assign(addressForm, {
      id: address.id,
      receiver_name: address.receiver_name,
      phone: address.phone,
      region: regionArray,
      province: address.province,
      city: address.city,
      district: address.district,
      detail: address.detail,
      is_default: !!address.is_default  // 转换为布尔值
    })
  } else {
    addressFormRef.value?.resetFields()
    Object.assign(addressForm, {
      id: null,
      receiver_name: '',
      phone: '',
      region: [],
      province: '',
      city: '',
      district: '',
      detail: '',
      is_default: false
    })
  }
  addressDialogVisible.value = true
}

// 保存地址
const handleSaveAddress = async () => {
  await addressFormRef.value.validate(async (valid) => {
    if (!valid) return

    // 检查地区是否已选择
    if (!addressForm.region || addressForm.region.length < 2) {
      ElMessage.error('请选择地区信息')
      return
    }

    // 处理 2 级（直辖市）或 3 级（普通省份）地区
    let province, city, district
    if (addressForm.region.length === 2) {
      // 直辖市：[北京市, 朝阳区]
      province = addressForm.region[0]
      city = addressForm.region[0]
      district = addressForm.region[1]
    } else {
      // 普通省份：[广东省, 广州市, 天河区]
      ;[province, city, district] = addressForm.region
    }

    // 确保所有字段都有值
    const data = {
      receiver_name: addressForm.receiver_name?.trim(),
      phone: addressForm.phone?.trim(),
      province: province || '',
      city: city || '',
      district: district || '',
      detail: addressForm.detail?.trim(),
      is_default: addressForm.is_default ? 1 : 0
    }

    try {
      if (addressForm.id) {
        await updateAddress(addressForm.id, data)
        ElMessage.success('地址更新成功')
      } else {
        await createAddress(data)
        ElMessage.success('地址添加成功')
      }
      addressDialogVisible.value = false
      await loadAddresses()
    } catch (error) {
      console.error('保存地址失败:', error)
      const errorMsg = (error.response && error.response.data && error.response.data.message) || '保存失败'
      ElMessage.error(errorMsg)
    }
  })
}

// 删除地址
const handleDeleteAddress = async (address) => {
  try {
    await ElMessageBox.confirm('确定要删除该地址吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await deleteAddress(address.id)
    ElMessage.success('删除成功')
    await loadAddresses()
  } catch (error) {
    // 取消删除
  }
}

// 加载收藏列表
const loadFavorites = async () => {
  loading.value = true
  try {
    const res = await getFavorites({
      page: favoritePagination.page,
      limit: favoritePagination.limit
    })
    if (res?.data) {
      favorites.value = res.data.favorites || []
      favoritePagination.total = res.data.pagination?.total || 0
    } else {
      favorites.value = []
      favoritePagination.total = 0
    }
  } catch (error) {
    console.error('获取收藏列表失败:', error)
    favorites.value = []
    favoritePagination.total = 0
    ElMessage.error('获取收藏列表失败')
  } finally {
    loading.value = false
  }
}

// 取消收藏
const handleRemoveFavorite = async (productId) => {
  try {
    await removeFavorite(productId)
    // 先更新本地状态
    favoriteStore.favoriteIds.delete(productId)
    favorites.value = favorites.value.filter(f => f.id !== productId)
    favoritePagination.total = Math.max(0, favoritePagination.total - 1)
    ElMessage.success('取消收藏成功')
  } catch (error) {
    console.error('取消收藏失败:', error)
    const errorMsg = (error.response && error.response.data && error.response.data.message) || '取消收藏失败'
    ElMessage.error(errorMsg)
  }
}

// 清空收藏
const handleClearFavorites = async () => {
  try {
    await ElMessageBox.confirm('确定要清空所有收藏吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await clearFavorites()
    ElMessage.success('清空成功')
    favorites.value = []
    favoritePagination.total = 0
    favoriteStore.clearLocal()
  } catch (error) {
    // 取消清空
  }
}

// 菜单选择
const handleMenuSelect = (index) => {
  activeMenu.value = index
  if (index === 'points') {
    loadPointsHistory()
  } else if (index === 'address') {
    loadAddresses()
  } else if (index === 'favorites') {
    loadFavorites()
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
    router.push('/user/login')
  } catch (e) {
    // 取消登出
  }
}

// 初始化
onMounted(() => {
  loadProfile()
  cartStore.fetchCart()
})
</script>

<style scoped>
.profile-page {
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

/* 纯 Flexbox 布局 */
.profile-layout {
  display: flex;
  gap: 20px;
  align-items: stretch;
  height: 100%;
  flex: 1;
}

.sidebar {
  flex: 0 0 260px;
  min-width: 260px;
  display: flex;
  flex-direction: column;
}

.content-area {
  flex: 1;
  min-width: 0;
  display: flex;
  justify-content: flex-start;
}

/* 固定宽度容器 - 确保所有内容卡片宽度一致 */
.content-wrapper {
  width: 100%;
  flex-shrink: 0;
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
}

/* 移除 el-menu 的右边框线 */
.menu-card :deep(.el-menu) {
  border-right: none;
}

.menu-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.menu-card .a-body {
  padding: 20px 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* 右侧内容卡片：固定宽度和高度 */
.content-card {
  height: 100%;
  box-sizing: border-box;
}

/* 确保内部组件不撑开容器 */
.content-card .card-body {
  width: 100%;
  box-sizing: border-box;
}

/* 表单居中容器 */
.form-container {
  max-width: 500px;
  margin: 0 auto;
}

.content-card :deep(.el-form) {
  max-width: 100%;
}

.content-card :deep(.el-table) {
  width: 100%;
}

.user-info {
  text-align: center;
  padding: 20px 0;
}

.user-info h3 {
  margin: 10px 0 5px;
  color: #303133;
}

.favorites-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
  min-height: 200px;
}

/* 空状态居中 */
.favorites-grid :deep(.el-empty) {
  grid-column: 1 / -1;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 200px;
}

.favorite-card {
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  overflow: hidden;
  transition: box-shadow 0.3s;
}

.favorite-card:hover {
  box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.15);
}

.favorite-image {
  width: 100%;
  height: 160px;
  position: relative;
  overflow: hidden;
  background-color: #f5f5f5;
}

.favorite-image .image-slot {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #ccc;
}

.favorite-info {
  padding: 15px;
}

.favorite-name {
  font-size: 14px;
  font-weight: bold;
  margin: 0 0 10px 0;
  color: #303133;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  text-overflow: ellipsis;
  min-height: 40px;
}

.favorite-points {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 10px;
  color: #F56C6C;
  font-weight: bold;
}

.favorite-actions {
  display: flex;
  gap: 10px;
}

.favorite-actions .el-button {
  flex: 1;
}
</style>
