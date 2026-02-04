const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');

// 用户登录
router.post('/login/user', authController.userLogin);

// 管理员登录
router.post('/login/admin', authController.adminLogin);

// 获取当前用户信息（需要认证）
router.get('/me', auth, authController.getCurrentUser);

// 登出（需要认证）
router.post('/logout', auth, authController.logout);

module.exports = router;
