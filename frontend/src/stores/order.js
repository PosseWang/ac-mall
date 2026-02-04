import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  createOrder,
  getOrders,
  getOrderById,
  cancelOrder
} from '@/api/order'
import { ElMessage } from 'element-plus'

export const useOrderStore = defineStore('order', () => {
  // 状态
  const orders = ref([])
  const currentOrder = ref(null)
  const loading = ref(false)

  // 订单状态映射
  const statusMap = {
    pending: '待处理',
    processing: '处理中',
    shipped: '已发货',
    completed: '已完成',
    cancelled: '已取消'
  }

  // 订单状态类型
  const statusTypeMap = {
    pending: 'warning',
    processing: 'primary',
    shipped: 'info',
    completed: 'success',
    cancelled: 'danger'
  }

  // 获取订单列表
  const fetchOrders = async (params = {}) => {
    loading.value = true
    try {
      const res = await getOrders(params)
      orders.value = res.data.orders
      return res.data
    } catch (error) {
      console.error('获取订单列表失败:', error)
      return null
    } finally {
      loading.value = false
    }
  }

  // 获取订单详情
  const fetchOrderById = async (id) => {
    loading.value = true
    try {
      const res = await getOrderById(id)
      currentOrder.value = res.data
      return res.data
    } catch (error) {
      console.error('获取订单详情失败:', error)
      return null
    } finally {
      loading.value = false
    }
  }

  // 创建订单
  const create = async (orderData) => {
    try {
      const res = await createOrder(orderData)
      ElMessage.success(res.message || '订单创建成功')
      // 刷新订单列表
      await fetchOrders()
      return res.data
    } catch (error) {
      console.error('创建订单失败:', error)
      return null
    }
  }

  // 取消订单
  const cancel = async (id) => {
    try {
      const res = await cancelOrder(id)
      ElMessage.success(res.message || '订单已取消')
      // 更新本地状态
      const index = orders.value.findIndex(o => o.id === id)
      if (index !== -1) {
        orders.value[index].status = 'cancelled'
      }
      if (currentOrder.value?.id === id) {
        currentOrder.value.status = 'cancelled'
      }
      return true
    } catch (error) {
      console.error('取消订单失败:', error)
      return false
    }
  }

  // 获取订单状态文本
  const getStatusText = (status) => {
    return statusMap[status] || status
  }

  // 获取订单状态类型
  const getStatusType = (status) => {
    return statusTypeMap[status] || 'info'
  }

  return {
    orders,
    currentOrder,
    loading,
    fetchOrders,
    fetchOrderById,
    create,
    cancel,
    getStatusText,
    getStatusType
  }
})
