import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getProducts } from '@/api/product'
import { getCategories } from '@/api/category'

export const useProductStore = defineStore('product', () => {
  // 状态
  const products = ref([])
  const categories = ref([])
  const loading = ref(false)

  // 获取商品列表
  const fetchProducts = async (params = {}) => {
    loading.value = true
    try {
      const res = await getProducts(params)
      products.value = res.data.products
      return res.data
    } catch (error) {
      console.error('获取商品列表失败:', error)
      return null
    } finally {
      loading.value = false
    }
  }

  // 获取分类列表
  const fetchCategories = async () => {
    try {
      const res = await getCategories()
      categories.value = res.data
      return res.data
    } catch (error) {
      console.error('获取分类列表失败:', error)
      return []
    }
  }

  return {
    products,
    categories,
    loading,
    fetchProducts,
    fetchCategories
  }
})
