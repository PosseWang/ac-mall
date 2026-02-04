import request from '@/utils/request'

/**
 * 获取用户收货地址列表
 */
export function getAddresses() {
  return request({
    url: '/user/addresses',
    method: 'get'
  })
}

/**
 * 获取收货地址详情
 */
export function getAddressById(id) {
  return request({
    url: `/user/addresses/${id}`,
    method: 'get'
  })
}

/**
 * 添加收货地址
 */
export function createAddress(data) {
  return request({
    url: '/user/addresses',
    method: 'post',
    data
  })
}

/**
 * 更新收货地址
 */
export function updateAddress(id, data) {
  return request({
    url: `/user/addresses/${id}`,
    method: 'put',
    data
  })
}

/**
 * 删除收货地址
 */
export function deleteAddress(id) {
  return request({
    url: `/user/addresses/${id}`,
    method: 'delete'
  })
}

/**
 * 设置默认地址
 */
export function setDefaultAddress(id) {
  return request({
    url: `/user/addresses/${id}/default`,
    method: 'put'
  })
}
