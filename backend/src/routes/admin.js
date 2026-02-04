const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');

// 所有路由都需要管理员认证
router.use(auth);
router.use(adminAuth);

// 用户管理路由
router.post('/users', adminController.createUser);
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUserById);
router.put('/users/:id', adminController.updateUser);
router.put('/users/:id/points', adminController.adjustUserPoints);
router.put('/users/:id/status', adminController.updateUserStatus);
router.delete('/users/:id', adminController.deleteUser);

// 统计数据路由
router.get('/statistics/sales', (req, res, next) => {
  req.params.type = 'sales';
  adminController.getStatistics(req, res, next);
});
router.get('/statistics/users', (req, res, next) => {
  req.params.type = 'users';
  adminController.getStatistics(req, res, next);
});
router.get('/statistics/points', (req, res, next) => {
  req.params.type = 'points';
  adminController.getStatistics(req, res, next);
});

module.exports = router;
