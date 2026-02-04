import { defineStore } from 'pinia'
import { ref } from 'vue'
import { userLogin, adminLogin, getCurrentUser, logout as logoutApi } from '@/api/auth'
import { ElMessage } from 'element-plus'

export const useAuthStore = defineStore('auth', () => {
  // 状态
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(null)
  const isLoggedIn = ref(false)

  // 初始化：从localStorage恢复用户信息
  const userStr = localStorage.getItem('user')
  if (userStr) {
    try {
      user.value = JSON.parse(userStr)
      isLoggedIn.value = true
    } catch (e) {
      localStorage.removeItem('user')
    }
  }

  // 用户登录
  const loginAsUser = async (username, password) => {
    try {
      const res = await userLogin({ username, password })
      
      // 保存token和用户信息
      token.value = res.data.token
      user.value = res.data.user
      isLoggedIn.value = true
      
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      
      ElMessage.success('登录成功')
      return true
    } catch (error) {
      ElMessage.error(error.message || '登录失败')
      return false
    }
  }

  // 管理员登录
  const loginAsAdmin = async (username, password) => {
    try {
      const res = await adminLogin({ username, password })
      
      // 保存token和用户信息
      token.value = res.data.token
      user.value = res.data.user
      isLoggedIn.value = true
      
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      
      ElMessage.success('登录成功')
      return true
    } catch (error) {
      ElMessage.error(error.message || '登录失败')
      return false
    }
  }

  // 刷新用户信息
  const refreshUser = async () => {
    try {
      const res = await getCurrentUser()
      user.value = res.data
      localStorage.setItem('user', JSON.stringify(res.data))
    } catch (error) {
      console.error('刷新用户信息失败:', error)
    }
  }

  // 登出
  const logout = async () => {
    try {
      await logoutApi()
    } catch (error) {
      console.error('登出API调用失败:', error)
    } finally {
      // 清除本地数据
      token.value = ''
      user.value = null
      isLoggedIn.value = false
      
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      
      ElMessage.success('已登出')
    }
  }

  // 检查是否为管理员
  const isAdmin = () => {
    return user.value?.role === 'admin'
  }

  return {
    token,
    user,
    isLoggedIn,
    loginAsUser,
    loginAsAdmin,
    refreshUser,
    logout,
    isAdmin
  }
})
