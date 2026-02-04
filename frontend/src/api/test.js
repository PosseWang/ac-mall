import request from '@/utils/request'

/**
 * 健康检查
 */
export function healthCheck() {
  return request({
    url: '/health',
    method: 'get'
  })
}

/**
 * 数据库连接测试
 */
export function testDatabase() {
  return request({
    url: '/test/database',
    method: 'get'
  })
}
