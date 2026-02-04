<template>
  <div class="image-upload">
    <el-upload
      class="upload-component"
      :action="uploadUrl"
      :headers="uploadHeaders"
      :show-file-list="false"
      :before-upload="beforeUpload"
      :on-success="handleSuccess"
      :on-error="handleError"
      :disabled="uploading"
      name="image"
    >
      <div v-if="imageUrl" class="image-preview">
        <img :src="imageUrl" alt="商品图片" />
        <div class="image-overlay">
          <el-icon @click.stop="handleRemove" class="delete-icon"><Delete /></el-icon>
          <el-icon class="upload-icon"><Upload /></el-icon>
        </div>
      </div>
      <div v-else class="upload-placeholder">
        <el-icon v-if="!uploading" class="upload-icon-large"><Plus /></el-icon>
        <el-icon v-else class="is-loading"><Loading /></el-icon>
        <div class="upload-text">{{ uploading ? '上传中...' : '点击上传图片' }}</div>
        <div class="upload-tip">支持 jpg/png/gif/webp，不超过5MB</div>
      </div>
    </el-upload>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Upload, Delete, Loading } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue'])

const authStore = useAuthStore()
const uploading = ref(false)
const imageUrl = ref(props.modelValue)

// 监听父组件传入的值变化
watch(() => props.modelValue, (newVal) => {
  imageUrl.value = newVal
})

// 上传地址 (使用相对路径,由Vite代理转发)
const uploadUrl = computed(() => {
  return '/api/upload/image'
})

// 上传请求头(包含JWT token)
const uploadHeaders = computed(() => {
  return {
    'Authorization': `Bearer ${authStore.token}`
  }
})

// 上传前验证
const beforeUpload = (file) => {
  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name)
  const isLt5M = file.size / 1024 / 1024 < 5

  if (!isImage) {
    ElMessage.error('只能上传图片文件!')
    return false
  }
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过 5MB!')
    return false
  }
  
  uploading.value = true
  return true
}

// 上传成功
const handleSuccess = (response) => {
  uploading.value = false
  if (response.success) {
    imageUrl.value = response.data.url
    emit('update:modelValue', response.data.url)
    ElMessage.success('图片上传成功')
  } else {
    ElMessage.error(response.message || '图片上传失败')
  }
}

// 上传失败
const handleError = (error) => {
  uploading.value = false
  console.error('Upload error:', error)
  ElMessage.error('图片上传失败，请重试')
}

// 删除图片
const handleRemove = () => {
  imageUrl.value = ''
  emit('update:modelValue', '')
}
</script>

<style scoped>
.image-upload {
  width: 148px;
  height: 148px;
}

.upload-component {
  width: 100%;
  height: 100%;
}

:deep(.el-upload) {
  width: 100%;
  height: 100%;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: var(--el-transition-duration-fast);
}

:deep(.el-upload:hover) {
  border-color: var(--el-color-primary);
}

.upload-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary);
  padding: 8px;
  box-sizing: border-box;
}

.upload-icon-large {
  font-size: 24px;
  color: var(--el-text-color-secondary);
  margin-bottom: 4px;
}

.upload-text {
  font-size: 12px;
  margin-bottom: 2px;
  line-height: 1.4;
  text-align: center;
}

.upload-tip {
  font-size: 10px;
  color: var(--el-text-color-placeholder);
  text-align: center;
  padding: 0 4px;
  line-height: 1.2;
}

.image-preview {
  width: 100%;
  height: 100%;
  position: relative;
}

.image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  opacity: 0;
  transition: opacity 0.3s;
}

.image-preview:hover .image-overlay {
  opacity: 1;
}

.upload-icon,
.delete-icon {
  font-size: 20px;
  color: #fff;
  cursor: pointer;
  transition: transform 0.3s;
}

.upload-icon:hover,
.delete-icon:hover {
  transform: scale(1.2);
}

.is-loading {
  font-size: 24px;
  color: var(--el-color-primary);
  animation: rotating 2s linear infinite;
}

@keyframes rotating {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>
