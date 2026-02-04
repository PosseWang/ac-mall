import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getFavorites, addFavorite, removeFavorite, checkFavorite } from '@/api/favorite'

export const useFavoriteStore = defineStore('favorite', () => {
  // 收藏列表
  const favorites = ref([])
  // 收藏商品ID集合
  const favoriteIds = ref(new Set())
  // 加载状态
  const loading = ref(false)

  // 加载收藏列表
  const loadFavorites = async () => {
    loading.value = true
    try {
      const res = await getFavorites()
      favorites.value = res.data.favorites
      // 更新收藏ID集合
      favoriteIds.value = new Set(res.data.favorites.map(f => f.id))
    } catch (error) {
      console.error('获取收藏列表失败:', error)
    } finally {
      loading.value = false
    }
  }

  // 添加收藏
  const toggleFavorite = async (productId) => {
    try {
      if (favoriteIds.value.has(productId)) {
        await removeFavorite(productId)
        favoriteIds.value.delete(productId)
        favorites.value = favorites.value.filter(f => f.id !== productId)
        return false // 已取消收藏
      } else {
        await addFavorite({ product_id: productId })
        favoriteIds.value.add(productId)
        await loadFavorites() // 重新加载以获取完整商品信息
        return true // 已收藏
      }
    } catch (error) {
      console.error('操作收藏失败:', error)
      throw error
    }
  }

  // 检查是否收藏
  const isFavorite = (productId) => {
    return favoriteIds.value.has(productId)
  }

  // 清空收藏（本地）
  const clearLocal = () => {
    favorites.value = []
    favoriteIds.value.clear()
  }

  return {
    favorites,
    favoriteIds,
    loading,
    loadFavorites,
    toggleFavorite,
    isFavorite,
    clearLocal
  }
})
