import request from '@/utils/request'

/**
 * 用户个人中心API
 */

// 获取用户信息
export const getProfile = () => {
  return request({
    url: '/user/profile',
    method: 'get'
  })
}

// 更新用户信息
export const updateProfile = (data) => {
  return request({
    url: '/user/profile',
    method: 'put',
    data
  })
}

// 修改密码
export const changePassword = (data) => {
  return request({
    url: '/user/change-password',
    method: 'put',
    data
  })
}

// 获取积分历史
export const getPointsHistory = (params) => {
  return request({
    url: '/user/points/history',
    method: 'get',
    params
  })
}

// 获取收货地址列表
export const getAddresses = () => {
  return request({
    url: '/user/addresses',
    method: 'get'
  })
}

// 添加收货地址
export const createAddress = (data) => {
  return request({
    url: '/user/addresses',
    method: 'post',
    data
  })
}

// 更新收货地址
export const updateAddress = (id, data) => {
  return request({
    url: `/user/addresses/${id}`,
    method: 'put',
    data
  })
}

// 删除收货地址
export const deleteAddress = (id) => {
  return request({
    url: `/user/addresses/${id}`,
    method: 'delete'
  })
}

// 设置默认地址
export const setDefaultAddress = (id) => {
  return request({
    url: `/user/addresses/${id}/default`,
    method: 'put'
  })
}
