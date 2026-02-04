import request from '@/utils/request'

/**
 * 获取购物车
 */
export function getCart() {
  return request({
    url: '/cart',
    method: 'get'
  })
}

/**
 * 添加商品到购物车
 */
export function addToCart(data) {
  return request({
    url: '/cart',
    method: 'post',
    data
  })
}

/**
 * 更新购物车商品数量
 */
export function updateCartItem(id, quantity) {
  return request({
    url: `/cart/${id}`,
    method: 'put',
    data: { quantity }
  })
}

/**
 * 删除购物车商品
 */
export function removeFromCart(id) {
  return request({
    url: `/cart/${id}`,
    method: 'delete'
  })
}

/**
 * 清空购物车
 */
export function clearCart() {
  return request({
    url: '/cart',
    method: 'delete'
  })
}

/**
 * 批量删除购物车商品
 */
export function batchRemove(ids) {
  return request({
    url: '/cart/batch-remove',
    method: 'post',
    data: { ids }
  })
}
