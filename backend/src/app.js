const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const errorHandler = require('./middleware/errorHandler');
const Response = require('./utils/response');

const app = express();

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 健康检查和连通性测试路由
app.get('/api/health', (req, res) => {
  Response.success(res, {
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'Internal Mall Backend',
    version: '1.0.0'
  }, '服务运行正常');
});

// 测试数据库连接
app.get('/api/test/database', async (req, res) => {
  try {
    const database = require('./config/database');
    const db = database.getDB();
    
    if (!db) {
      throw new Error('数据库未连接');
    }

    // 测试查询
    const result = await database.get('SELECT COUNT(*) as count FROM users');
    
    Response.success(res, {
      connected: true,
      userCount: result.count,
      message: '数据库连接正常'
    }, '数据库测试成功');
  } catch (error) {
    Response.serverError(res, '数据库连接失败', error.message);
  }
});

// API路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/product'));
app.use('/api/categories', require('./routes/category'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/order'));
app.use('/api/user', require('./routes/user'));
app.use('/api/favorites', require('./routes/favorite'));
app.use('/api/reviews', require('./routes/review'));
app.use('/api/admin', require('./routes/admin'));

// 404处理
app.use((req, res) => {
  Response.notFound(res, '请求的接口不存在');
});

// 全局错误处理
app.use(errorHandler);

module.exports = app;
