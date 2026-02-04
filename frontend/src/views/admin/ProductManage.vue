<template>
  <div class="product-manage">
    <el-container>
      <!-- 顶部导航栏 -->
      <el-header class="header">
        <div class="header-content">
          <div class="logo" @click="$router.push('/admin/dashboard')">
            <el-icon :size="24"><Setting /></el-icon>
            <span>管理后台</span>
          </div>
          <div class="user-info">
            <el-button type="primary" @click="$router.push('/admin/products')">商品管理</el-button>
            <el-button @click="$router.push('/admin/orders')">订单管理</el-button>
            <el-button @click="$router.push('/admin/users')">用户管理</el-button>
            <el-button @click="$router.push('/admin/statistics')">数据统计</el-button>
            <el-text>管理员：{{ authStore.user?.username }}</el-text>
            <el-button type="danger" size="small" @click="handleLogout">
              退出登录
            </el-button>
          </div>
        </div>
      </el-header>

      <!-- 主体内容 -->
      <el-main class="main">
        <el-card>
          <!-- 工具栏 -->
          <div class="toolbar">
            <div class="toolbar-left">
              <el-button type="primary" @click="handleAdd">
                <el-icon><Plus /></el-icon>
                新增商品
              </el-button>
              <el-button @click="loadData">
                <el-icon><Refresh /></el-icon>
                刷新
              </el-button>
            </div>
            
            <div class="toolbar-right">
              <el-select 
                v-model="queryParams.category" 
                placeholder="选择分类" 
                clearable
                style="width: 150px"
                @change="handleQuery"
              >
                <el-option
                  v-for="cat in categories"
                  :key="cat.id"
                  :label="cat.name"
                  :value="cat.id"
                />
              </el-select>
              
              <el-select 
                v-model="queryParams.status" 
                placeholder="商品状态" 
                clearable
                style="width: 120px"
                @change="handleQuery"
              >
                <el-option label="已上架" value="active" />
                <el-option label="已下架" value="inactive" />
              </el-select>
              
              <el-input
                v-model="queryParams.search"
                placeholder="搜索商品名称"
                style="width: 200px"
                clearable
                @keyup.enter="handleQuery"
                @clear="handleQuery"
              >
                <template #append>
                  <el-button :icon="Search" @click="handleQuery" />
                </template>
              </el-input>
            </div>
          </div>

          <!-- 商品表格 -->
          <el-table 
            :data="products" 
            v-loading="loading"
            style="width: 100%; margin-top: 20px"
            stripe
          >
            <el-table-column prop="id" label="ID" width="60" />
            <el-table-column label="商品图片" width="100" align="center">
              <template #default="{ row }">
                <el-image 
                  v-if="row.image_url"
                  :src="row.image_url" 
                  fit="cover"
                  style="width: 60px; height: 60px; border-radius: 4px;"
                  :preview-src-list="[row.image_url]"
                />
                <el-text v-else type="info">无图片</el-text>
              </template>
            </el-table-column>
            <el-table-column prop="name" label="商品名称" min-width="150" />
            <el-table-column prop="category_name" label="分类" width="100" />
            <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
            <el-table-column prop="points" label="所需积分" width="100" align="center">
              <template #default="{ row }">
                <el-tag type="warning">{{ row.points }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="stock" label="库存" width="80" align="center">
              <template #default="{ row }">
                <el-text :type="row.stock > 0 ? 'success' : 'danger'">
                  {{ row.stock }}
                </el-text>
              </template>
            </el-table-column>
            <el-table-column prop="sales" label="销量" width="80" align="center" />
            <el-table-column prop="status" label="状态" width="80" align="center">
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'info'">
                  {{ row.status === 'active' ? '上架' : '下架' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200">
              <template #default="{ row }">
                <el-button 
                  size="small" 
                  type="primary" 
                  link
                  @click="handleEdit(row)"
                >
                  编辑
                </el-button>
                <el-button 
                  size="small" 
                  :type="row.status === 'active' ? 'warning' : 'success'"
                  link
                  @click="handleToggleStatus(row)"
                >
                  {{ row.status === 'active' ? '下架' : '上架' }}
                </el-button>
                <el-button 
                  size="small" 
                  type="info"
                  link
                  @click="handleUpdateStock(row)"
                >
                  库存
                </el-button>
                <el-button 
                  size="small" 
                  type="danger" 
                  link
                  @click="handleDelete(row)"
                >
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <!-- 分页 -->
          <el-pagination
            v-model:current-page="queryParams.page"
            v-model:page-size="queryParams.limit"
            :total="total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleQuery"
            @current-change="loadData"
            style="margin-top: 20px; justify-content: flex-end"
          />
        </el-card>
      </el-main>
    </el-container>

    <!-- 新增/编辑商品对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      @close="resetForm"
    >
      <el-form 
        ref="formRef"
        :model="form" 
        :rules="rules" 
        label-width="100px"
      >
        <el-form-item label="商品名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入商品名称" />
        </el-form-item>
        
        <el-form-item label="商品分类" prop="category_id">
          <el-select v-model="form.category_id" placeholder="请选择分类" style="width: 100%">
            <el-option
              v-for="cat in categories"
              :key="cat.id"
              :label="cat.name"
              :value="cat.id"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="所需积分" prop="points">
          <el-input-number 
            v-model="form.points" 
            :min="0" 
            :step="10"
            style="width: 100%"
          />
        </el-form-item>
        
        <el-form-item label="库存数量" prop="stock">
          <el-input-number 
            v-model="form.stock" 
            :min="0" 
            style="width: 100%"
          />
        </el-form-item>
        
        <el-form-item label="商品描述" prop="description">
          <el-input 
            v-model="form.description" 
            type="textarea" 
            :rows="4"
            placeholder="请输入商品描述"
          />
        </el-form-item>
        
        <el-form-item label="商品图片">
          <ImageUpload v-model="form.image_url" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 更新库存对话框 -->
    <el-dialog
      v-model="stockDialogVisible"
      title="更新库存"
      width="400px"
    >
      <el-form label-width="80px">
        <el-form-item label="当前库存">
          <el-text size="large">{{ currentProduct?.stock }}</el-text>
        </el-form-item>
        <el-form-item label="新库存">
          <el-input-number 
            v-model="newStock" 
            :min="0" 
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="stockDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitUpdateStock" :loading="submitLoading">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Setting, 
  Plus, 
  Refresh, 
  Search 
} from '@element-plus/icons-vue'
import { 
  getProducts, 
  createProduct, 
  updateProduct, 
  deleteProduct,
  updateProductStatus,
  updateProductStock
} from '@/api/product'
import { getCategories } from '@/api/category'
import ImageUpload from '@/components/ImageUpload.vue'

const router = useRouter()
const authStore = useAuthStore()

// 数据
const products = ref([])
const categories = ref([])
const loading = ref(false)
const total = ref(0)

// 查询参数
const queryParams = reactive({
  page: 1,
  limit: 20,
  category: '',
  status: '',
  search: ''
})

// 对话框
const dialogVisible = ref(false)
const dialogTitle = ref('新增商品')
const formRef = ref(null)
const submitLoading = ref(false)
const isEdit = ref(false)
const editId = ref(null)

const form = reactive({
  name: '',
  description: '',
  category_id: '',
  points: 0,
  stock: 0,
  image_url: ''
})

const rules = {
  name: [{ required: true, message: '请输入商品名称', trigger: 'blur' }],
  category_id: [{ required: true, message: '请选择分类', trigger: 'change' }],
  points: [{ required: true, message: '请输入积分', trigger: 'blur' }]
}

// 库存对话框
const stockDialogVisible = ref(false)
const currentProduct = ref(null)
const newStock = ref(0)

// 加载数据
const loadData = async () => {
  loading.value = true
  try {
    const params = {
      page: queryParams.page,
      limit: queryParams.limit
    }
    
    if (queryParams.category) params.category = queryParams.category
    if (queryParams.status) params.status = queryParams.status
    if (queryParams.search) params.search = queryParams.search
    
    const res = await getProducts(params)
    products.value = res.data.products
    total.value = res.data.total
  } catch (error) {
    ElMessage.error('加载商品列表失败')
  } finally {
    loading.value = false
  }
}

// 加载分类
const loadCategories = async () => {
  try {
    const res = await getCategories()
    categories.value = res.data
  } catch (error) {
    ElMessage.error('加载分类失败')
  }
}

// 查询
const handleQuery = () => {
  queryParams.page = 1
  loadData()
}

// 新增
const handleAdd = () => {
  isEdit.value = false
  dialogTitle.value = '新增商品'
  dialogVisible.value = true
}

// 编辑
const handleEdit = (row) => {
  isEdit.value = true
  editId.value = row.id
  dialogTitle.value = '编辑商品'
  
  Object.assign(form, {
    name: row.name,
    description: row.description,
    category_id: row.category_id,
    points: row.points,
    stock: row.stock,
    image_url: row.image_url || ''
  })
  
  dialogVisible.value = true
}

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    submitLoading.value = true
    try {
      if (isEdit.value) {
        await updateProduct(editId.value, form)
        ElMessage.success('更新成功')
      } else {
        await createProduct(form)
        ElMessage.success('创建成功')
      }
      
      dialogVisible.value = false
      loadData()
    } catch (error) {
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitLoading.value = false
    }
  })
}

// 删除
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除商品"${row.name}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await deleteProduct(row.id)
    ElMessage.success('删除成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '删除失败')
    }
  }
}

// 切换状态
const handleToggleStatus = async (row) => {
  const newStatus = row.status === 'active' ? 'inactive' : 'active'
  const action = newStatus === 'active' ? '上架' : '下架'
  
  try {
    await ElMessageBox.confirm(
      `确定要${action}商品"${row.name}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await updateProductStatus(row.id, newStatus)
    ElMessage.success(`${action}成功`)
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || `${action}失败`)
    }
  }
}

// 更新库存
const handleUpdateStock = (row) => {
  currentProduct.value = row
  newStock.value = row.stock
  stockDialogVisible.value = true
}

const submitUpdateStock = async () => {
  submitLoading.value = true
  try {
    await updateProductStock(currentProduct.value.id, newStock.value)
    ElMessage.success('库存更新成功')
    stockDialogVisible.value = false
    loadData()
  } catch (error) {
    ElMessage.error(error.message || '更新失败')
  } finally {
    submitLoading.value = false
  }
}

// 重置表单
const resetForm = () => {
  if (formRef.value) {
    formRef.value.resetFields()
  }
  Object.assign(form, {
    name: '',
    description: '',
    category_id: '',
    points: 0,
    stock: 0,
    image_url: ''
  })
}

// 登出
const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await authStore.logout()
    router.push('/')
  } catch (e) {
    // 取消登出
  }
}

// 初始化
onMounted(() => {
  loadCategories()
  loadData()
})
</script>

<style scoped>
.product-manage {
  height: 100vh;
  background-color: #f5f5f5;
  overflow-y: scroll;
}

.product-manage .el-container {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.header {
  background-color: #fff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.header-content {
  height: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 20px;
  font-weight: bold;
  color: #67C23A;
  cursor: pointer;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 15px;
  flex-wrap: wrap;
}

.main {
  padding: 20px;
  width: 1400px;
  margin: 0 auto;
  flex: 1;
  overflow: hidden;
}

.main .el-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.main .el-card .el-table {
  flex: 1;
  overflow: auto;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
