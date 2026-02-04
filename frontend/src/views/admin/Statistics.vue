<template>
  <div class="statistics-page">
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
            <el-button @click="router.push('/admin/users')">用户管理</el-button>
            <el-button type="primary" @click="router.push('/admin/statistics')">数据统计</el-button>
            <el-text>管理员：{{ authStore.user?.username }}</el-text>
            <el-button type="danger" size="small" @click="handleLogout">
              退出登录
            </el-button>
          </div>
        </div>
      </el-header>

      <!-- 主体内容 -->
      <el-main class="main">
        <!-- 统计卡片 -->
        <el-row :gutter="20" class="stats-cards">
          <el-col :xs="24" :sm="12" :md="6">
            <el-card class="stat-card">
              <el-statistic title="总用户数" :value="stats.totalUsers || 0">
                <template #prefix>
                  <el-icon :size="20" color="#409EFF"><User /></el-icon>
                </template>
              </el-statistic>
            </el-card>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6">
            <el-card class="stat-card">
              <el-statistic title="总订单数" :value="stats.totalOrders || 0">
                <template #prefix>
                  <el-icon :size="20" color="#67C23A"><List /></el-icon>
                </template>
              </el-statistic>
            </el-card>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6">
            <el-card class="stat-card">
              <el-statistic title="总积分消耗" :value="stats.totalPointsSpent || 0" :precision="0">
                <template #prefix>
                  <el-icon :size="20" color="#E6A23C"><Coin /></el-icon>
                </template>
              </el-statistic>
            </el-card>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6">
            <el-card class="stat-card">
              <el-statistic title="总商品数" :value="stats.totalProducts || 0">
                <template #prefix>
                  <el-icon :size="20" color="#F56C6C"><Goods /></el-icon>
                </template>
              </el-statistic>
            </el-card>
          </el-col>
        </el-row>

        <!-- 图表区域 -->
        <el-row :gutter="20" style="margin-top: 20px">
          <!-- 销售趋势图 -->
          <el-col :xs="24" :md="16">
            <el-card class="chart-card">
              <template #header>
                <div class="chart-header">
                  <span>销售趋势（最近30天）</span>
                  <el-radio-group v-model="salesChartType" size="small" @change="loadSalesData">
                    <el-radio-button value="amount">积分</el-radio-button>
                    <el-radio-button value="count">订单数</el-radio-button>
                  </el-radio-group>
                </div>
              </template>
              <div ref="salesChartRef" class="chart-container"></div>
            </el-card>
          </el-col>

          <!-- 订单状态分布 -->
          <el-col :xs="24" :md="8">
            <el-card class="chart-card">
              <template #header>
                <span>订单状态分布</span>
              </template>
              <div ref="orderStatusChartRef" class="chart-container"></div>
            </el-card>
          </el-col>
        </el-row>

        <el-row :gutter="20" style="margin-top: 20px">
          <!-- 用户增长趋势 -->
          <el-col :xs="24" :md="12">
            <el-card class="chart-card">
              <template #header>
                <span>用户统计</span>
              </template>
              <div ref="userChartRef" class="chart-container"></div>
            </el-card>
          </el-col>

          <!-- 积分统计 -->
          <el-col :xs="24" :md="12">
            <el-card class="chart-card">
              <template #header>
                <span>积分统计</span>
              </template>
              <div ref="pointsChartRef" class="chart-container"></div>
            </el-card>
          </el-col>
        </el-row>

        <el-row :gutter="20" style="margin-top: 20px">
          <!-- 热门商品排行 -->
          <el-col :xs="24" :md="12">
            <el-card class="chart-card">
              <template #header>
                <span>热门商品 TOP10</span>
              </template>
              <div ref="productRankChartRef" class="chart-container"></div>
            </el-card>
          </el-col>

          <!-- 用户活跃度 -->
          <el-col :xs="24" :md="12">
            <el-card class="chart-card">
              <template #header>
                <span>用户活跃度（最近7天）</span>
              </template>
              <div ref="userActivityChartRef" class="chart-container"></div>
            </el-card>
          </el-col>
        </el-row>
      </el-main>
    </el-container>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Setting,
  User,
  List,
  Coin,
  Goods
} from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import {
  getStatistics
} from '@/api/admin'
import { getProducts } from '@/api/product'

const router = useRouter()
const authStore = useAuthStore()

// 统计数据
const stats = reactive({
  totalUsers: 0,
  totalOrders: 0,
  totalPointsSpent: 0,
  totalProducts: 0
})

const salesChartType = ref('amount')

// 保存销售数据
let salesChartData = null

// 图表实例
let salesChart = null
let orderStatusChart = null
let userChart = null
let pointsChart = null
let productRankChart = null
let userActivityChart = null

// 图表DOM引用
const salesChartRef = ref(null)
const orderStatusChartRef = ref(null)
const userChartRef = ref(null)
const pointsChartRef = ref(null)
const productRankChartRef = ref(null)
const userActivityChartRef = ref(null)

// 初始化销售趋势图
const initSalesChart = (data) => {
  if (!salesChart) {
    salesChart = echarts.init(salesChartRef.value)
  }

  const dates = data.dailySales?.map(item => item.date) || []
  const amounts = data.dailySales?.map(item => item.total_points || 0) || []
  const counts = data.dailySales?.map(item => item.order_count || 0) || []

  // 根据当前选择的类型显示对应的系列
  const showAmount = salesChartType.value === 'amount'
  const showCount = salesChartType.value === 'count'

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' }
    },
    legend: {
      data: ['积分消耗', '订单数'],
      selectedMode: false,
      selected: {
        '积分消耗': showAmount,
        '订单数': showCount
      },
      bottom: 10
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '80px',
      containLabel: false
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLabel: { rotate: 45, bottom: 10 }
    },
    yAxis: [
      {
        type: 'value',
        name: '积分',
        position: 'left',
        show: showAmount
      },
      {
        type: 'value',
        name: '订单数',
        position: 'right',
        show: showCount
      }
    ],
    series: [
      {
        name: '积分消耗',
        type: 'line',
        smooth: true,
        data: amounts,
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(230, 162, 60, 0.5)' },
            { offset: 1, color: 'rgba(230, 162, 60, 0.1)' }
          ])
        },
        itemStyle: { color: '#E6A23C' }
      },
      {
        name: '订单数',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        data: counts,
        itemStyle: { color: '#67C23A' }
      }
    ]
  }

  salesChart.setOption(option)
}

// 初始化订单状态分布图
const initOrderStatusChart = (data) => {
  if (!orderStatusChart) {
    orderStatusChart = echarts.init(orderStatusChartRef.value)
  }

  const statusData = data.statusDistribution?.map(item => ({
    name: getStatusName(item.status),
    value: item.count
  })) || []

  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)',
      confine: true
    },
    legend: {
      orient: 'horizontal',
      bottom: '5%',
      left: 'center'
    },
    series: [
      {
        name: '订单状态',
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['50%', '45%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: true,
          formatter: '{b}: {c}',
          rotate: 45,
          alignTo: 'labelLine',
          bleedMargin: 10
        },
        labelLine: {
          show: true,
          length: 15,
          length2: 10,
          smooth: false
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold'
          }
        },
        data: statusData
      }
    ]
  }

  orderStatusChart.setOption(option)
}

// 初始化用户统计图
const initUserChart = (data) => {
  if (!userChart) {
    userChart = echarts.init(userChartRef.value)
  }

  const userStats = data.userStats || {}

  const option = {
    tooltip: {
      trigger: 'item'
    },
    legend: {
      orient: 'vertical',
      left: 'left'
    },
    series: [
      {
        name: '用户类型',
        type: 'pie',
        radius: '50%',
        data: [
          { value: userStats.regular_users || 0, name: '普通用户', itemStyle: { color: '#409EFF' } },
          { value: userStats.admin_users || 0, name: '管理员', itemStyle: { color: '#E6A23C' } },
          { value: (userStats.total_users || 0) - (userStats.active_users || 0), name: '未激活', itemStyle: { color: '#909399' } }
        ],
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  }

  userChart.setOption(option)
}

// 初始化积分统计图
const initPointsChart = (data) => {
  if (!pointsChart) {
    pointsChart = echarts.init(pointsChartRef.value)
  }

  const pointsStats = data.pointsStats || []

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    legend: {
      data: ['积分统计']
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: pointsStats.map(item => getTypeName(item.type)),
      axisLabel: { rotate: 30 }
    },
    yAxis: {
      type: 'value',
      name: '积分'
    },
    series: [
      {
        name: '积分统计',
        type: 'bar',
        data: pointsStats.map(item => ({
          value: Math.abs(item.total_points || 0),
          itemStyle: {
            color: item.type === 'spend' || item.type === 'admin_deduct' ? '#F56C6C' : '#67C23A'
          }
        })),
        label: {
          show: true,
          position: 'top'
        }
      }
    ]
  }

  pointsChart.setOption(option)
}

// 初始化商品排行图
const initProductRankChart = async () => {
  if (!productRankChart) {
    productRankChart = echarts.init(productRankChartRef.value)
  }

  try {
    const res = await getProducts({ limit: 10, sort: 'sales_desc', status: 'active' })
    const products = res.data.products || []

    const option = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'value',
        name: '销量'
      },
      yAxis: {
        type: 'category',
        data: products.map(p => p.name).reverse()
      },
      series: [
        {
          name: '销量',
          type: 'bar',
          data: products.map(p => p.sales).reverse(),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#83bff6' },
              { offset: 1, color: '#188df0' }
            ])
          },
          label: {
            show: true,
            position: 'right'
          }
        }
      ]
    }

    productRankChart.setOption(option)
  } catch (error) {
    console.error('加载商品排行失败:', error)
  }
}

// 初始化用户活跃度图
const initUserActivityChart = () => {
  if (!userActivityChart) {
    userActivityChart = echarts.init(userActivityChartRef.value)
  }

  // 模拟最近7天的活跃度数据
  const dates = []
  const activeUsers = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    dates.push(date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }))
    activeUsers.push(Math.floor(Math.random() * 50) + 10)
  }

  const option = {
    tooltip: {
      trigger: 'axis'
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates
    },
    yAxis: {
      type: 'value',
      name: '活跃用户数'
    },
    series: [
      {
        name: '活跃用户',
        type: 'line',
        smooth: true,
        data: activeUsers,
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(64, 158, 255, 0.5)' },
            { offset: 1, color: 'rgba(64, 158, 255, 0.1)' }
          ])
        },
        itemStyle: { color: '#409EFF' }
      }
    ]
  }

  userActivityChart.setOption(option)
}

// 获取状态名称
const getStatusName = (status) => {
  const statusMap = {
    pending: '待处理',
    processing: '处理中',
    shipped: '已发货',
    completed: '已完成',
    cancelled: '已取消'
  }
  return statusMap[status] || status
}

// 获取类型名称
const getTypeName = (type) => {
  const typeMap = {
    earn: '获得',
    spend: '消费',
    admin_add: '管理员增加',
    admin_deduct: '管理员扣除',
    refund: '退款'
  }
  return typeMap[type] || type
}

// 加载销售数据
const loadSalesData = async () => {
  try {
    // 如果已有数据，直接使用
    if (salesChartData) {
      initSalesChart(salesChartData)
      return
    }
    // 否则从服务器获取
    const res = await getStatistics('sales')
    salesChartData = res.data
    initSalesChart(res.data)
  } catch (error) {
    console.error('加载销售数据失败:', error)
  }
}

// 加载所有统计数据
const loadAllStatistics = async () => {
  try {
    // 加载基础统计
    const [salesRes, usersRes, pointsRes] = await Promise.all([
      getStatistics('sales'),
      getStatistics('users'),
      getStatistics('points')
    ])

    // 更新统计卡片
    stats.totalUsers = usersRes.data.userStats?.total_users || 0
    stats.totalOrders = salesRes.data.statusDistribution?.reduce((sum, item) => sum + item.count, 0) || 0
    stats.totalPointsSpent = salesRes.data.statusDistribution?.reduce((sum, item) => {
      // 扣除积分的是所有非取消的订单（待处理、处理中、已发货、已完成）
      // 只有取消的订单会退还积分
      if (item.status !== 'cancelled') return sum + (item.total_points || 0)
      return sum
    }, 0) || 0

    // 获取商品总数
    const productsRes = await getProducts({ limit: 1 })
    stats.totalProducts = productsRes.data.total || 0

    // 保存销售数据
    salesChartData = salesRes.data

    // 初始化图表
    await nextTick()
    initSalesChart(salesRes.data)
    initOrderStatusChart(salesRes.data)
    initUserChart(usersRes.data)
    initPointsChart(pointsRes.data)
    initProductRankChart()
    initUserActivityChart()
  } catch (error) {
    console.error('加载统计数据失败:', error)
    ElMessage.error('加载统计数据失败')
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
    router.push('/admin/login')
  } catch (e) {
    // 取消登出
  }
}

// 窗口大小改变时重绘图表
const handleResize = () => {
  salesChart?.resize()
  orderStatusChart?.resize()
  userChart?.resize()
  pointsChart?.resize()
  productRankChart?.resize()
  userActivityChart?.resize()
}

onMounted(async () => {
  await loadAllStatistics()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  // 销毁图表实例
  salesChart?.dispose()
  orderStatusChart?.dispose()
  userChart?.dispose()
  pointsChart?.dispose()
  productRankChart?.dispose()
  userActivityChart?.dispose()
})
</script>

<style scoped>
.statistics-page {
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
}

.stats-cards {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.chart-card {
  margin-bottom: 20px;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
}

.chart-container {
  width: 100%;
  height: 350px;
}

@media (max-width: 768px) {
  .admin-info {
    gap: 8px;
  }

  .admin-info .el-button {
    font-size: 12px;
    padding: 5px 10px;
  }

  .chart-container {
    height: 250px;
  }
}
</style>
