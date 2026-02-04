import request from '@/utils/request'

// 上传单个图片
export const uploadImage = (file) => {
  const formData = new FormData()
  formData.append('image', file)
  
  return request({
    url: '/upload/image',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

// 上传多个图片
export const uploadImages = (files) => {
  const formData = new FormData()
  files.forEach(file => {
    formData.append('images', file)
  })
  
  return request({
    url: '/upload/images',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

// 删除图片
export const deleteImage = (filename) => {
  return request({
    url: `/upload/image/${filename}`,
    method: 'delete'
  })
}
