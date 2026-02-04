import request from '@/utils/request'

/**
 * 商品收藏API
 */

// 获取收藏列表
export const getFavorites = (params) => {
  return request({
    url: '/favorites',
    method: 'get',
    params
  })
}

// 添加收藏
export const addFavorite = (data) => {
  return request({
    url: '/favorites',
    method: 'post',
    data
  })
}

// 取消收藏
export const removeFavorite = (productId) => {
  return request({
    url: `/favorites/${productId}`,
    method: 'delete'
  })
}

// 检查是否收藏
export const checkFavorite = (productId) => {
  return request({
    url: `/favorites/check/${productId}`,
    method: 'get'
  })
}

// 清空收藏
export const clearFavorites = () => {
  return request({
    url: '/favorites',
    method: 'delete'
  })
}
