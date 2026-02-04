import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  batchRemove
} from '@/api/cart'
import { ElMessage } from 'element-plus'

export const useCartStore = defineStore('cart', () => {
  // 状态
  const items = ref([])
  const loading = ref(false)

  // 计算属性 - 购物车商品总数
  const itemCount = computed(() => items.value.length)

  // 计算属性 - 购物车总积分
  const totalPoints = computed(() => {
    return items.value.reduce((sum, item) => sum + (item.subtotal || 0), 0)
  })

  // 计算属性 - 可用商品数量（库存充足且商品有效）
  const availableItems = computed(() => {
    return items.value.filter(item => item.is_available && item.is_stock_enough)
  })

  // 获取购物车
  const fetchCart = async () => {
    loading.value = true
    try {
      const res = await getCart()
      items.value = res.data.items
      return res.data
    } catch (error) {
      console.error('获取购物车失败:', error)
      return null
    } finally {
      loading.value = false
    }
  }

  // 添加商品到购物车
  const addCartItem = async (productId, quantity = 1) => {
    try {
      const res = await addToCart({ product_id: productId, quantity })
      ElMessage.success(res.message || '添加成功')
      // 刷新购物车
      await fetchCart()
      return true
    } catch (error) {
      console.error('添加到购物车失败:', error)
      return false
    }
  }

  // 更新购物车商品数量
  const updateItem = async (id, quantity) => {
    try {
      const res = await updateCartItem(id, quantity)
      // 更新本地状态
      const index = items.value.findIndex(item => item.id === id)
      if (index !== -1) {
        items.value[index].quantity = quantity
        items.value[index].subtotal = quantity * items.value[index].points
      }
      return true
    } catch (error) {
      console.error('更新购物车失败:', error)
      return false
    }
  }

  // 删除购物车商品
  const removeItem = async (id) => {
    try {
      const res = await removeFromCart(id)
      ElMessage.success(res.message || '删除成功')
      // 从本地状态中移除
      items.value = items.value.filter(item => item.id !== id)
      return true
    } catch (error) {
      console.error('删除购物车商品失败:', error)
      return false
    }
  }

  // 清空购物车
  const clear = async () => {
    try {
      const res = await clearCart()
      ElMessage.success(res.message || '购物车已清空')
      items.value = []
      return true
    } catch (error) {
      console.error('清空购物车失败:', error)
      return false
    }
  }

  // 批量删除购物车商品
  const batchRemoveItems = async (ids) => {
    try {
      const res = await batchRemove(ids)
      ElMessage.success(res.message || '删除成功')
      // 从本地状态中移除
      items.value = items.value.filter(item => !ids.includes(item.id))
      return true
    } catch (error) {
      console.error('批量删除失败:', error)
      return false
    }
  }

  return {
    items,
    loading,
    itemCount,
    totalPoints,
    availableItems,
    fetchCart,
    addCartItem,
    updateItem,
    removeItem,
    clear,
    batchRemoveItems
  }
})
