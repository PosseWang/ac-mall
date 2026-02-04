import request from '@/utils/request'

/**
 * 创建订单
 */
export function createOrder(data) {
  return request({
    url: '/orders',
    method: 'post',
    data
  })
}

/**
 * 获取用户订单列表
 */
export function getOrders(params) {
  return request({
    url: '/orders',
    method: 'get',
    params
  })
}

/**
 * 获取订单详情
 */
export function getOrderById(id) {
  return request({
    url: `/orders/${id}`,
    method: 'get'
  })
}

/**
 * 取消订单
 */
export function cancelOrder(id) {
  return request({
    url: `/orders/${id}/cancel`,
    method: 'put'
  })
}

/**
 * 管理员获取所有订单
 */
export function getAllOrders(params) {
  return request({
    url: '/orders/admin/all',
    method: 'get',
    params
  })
}

/**
 * 管理员更新订单状态
 */
export function updateOrderStatus(id, status) {
  return request({
    url: `/orders/admin/${id}/status`,
    method: 'put',
    data: { status }
  })
}
