import request from '@/utils/request'

/**
 * 商品评价API
 */

// 获取商品评价列表
export const getReviews = (productId, params) => {
  return request({
    url: `/reviews/product/${productId}`,
    method: 'get',
    params
  })
}

// 创建商品评价
export const createReview = (productId, data) => {
  return request({
    url: `/reviews/product/${productId}`,
    method: 'post',
    data
  })
}

// 更新评价
export const updateReview = (reviewId, data) => {
  return request({
    url: `/reviews/${reviewId}`,
    method: 'put',
    data
  })
}

// 删除评价
export const deleteReview = (reviewId) => {
  return request({
    url: `/reviews/${reviewId}`,
    method: 'delete'
  })
}

// 获取我的评价历史
export const getMyReviews = (params) => {
  return request({
    url: '/reviews/my-reviews',
    method: 'get',
    params
  })
}
