import request from '@/utils/request'

/**
 * 管理员API
 */

// 创建用户
export const createUser = (data) => {
  return request({
    url: '/admin/users',
    method: 'post',
    data
  })
}

// 获取用户列表
export const getUsers = (params) => {
  return request({
    url: '/admin/users',
    method: 'get',
    params
  })
}

// 获取用户详情
export const getUserById = (id) => {
  return request({
    url: `/admin/users/${id}`,
    method: 'get'
  })
}

// 更新用户信息
export const updateUser = (id, data) => {
  return request({
    url: `/admin/users/${id}`,
    method: 'put',
    data
  })
}

// 调整用户积分
export const adjustUserPoints = (id, data) => {
  return request({
    url: `/admin/users/${id}/points`,
    method: 'put',
    data
  })
}

// 更新用户状态
export const updateUserStatus = (id, data) => {
  return request({
    url: `/admin/users/${id}/status`,
    method: 'put',
    data
  })
}

// 删除用户
export const deleteUser = (id) => {
  return request({
    url: `/admin/users/${id}`,
    method: 'delete'
  })
}

// 获取统计数据
export const getStatistics = (type) => {
  return request({
    url: `/admin/statistics/${type}`,
    method: 'get'
  })
}
