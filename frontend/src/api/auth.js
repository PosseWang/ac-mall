import request from '@/utils/request'

/**
 * 用户登录
 */
export function userLogin(data) {
  return request({
    url: '/auth/login/user',
    method: 'post',
    data
  })
}

/**
 * 管理员登录
 */
export function adminLogin(data) {
  return request({
    url: '/auth/login/admin',
    method: 'post',
    data
  })
}

/**
 * 获取当前用户信息
 */
export function getCurrentUser() {
  return request({
    url: '/auth/me',
    method: 'get'
  })
}

/**
 * 登出
 */
export function logout() {
  return request({
    url: '/auth/logout',
    method: 'post'
  })
}
