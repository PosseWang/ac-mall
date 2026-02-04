const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');

// 用户接口（需要认证）
router.post('/', auth, orderController.createOrder);
router.get('/', auth, orderController.getUserOrders);
router.get('/:id', auth, orderController.getOrderById);
router.put('/:id/cancel', auth, orderController.cancelOrder);

// 管理员接口（需要认证和管理员权限）
router.get('/admin/all', auth, adminAuth, orderController.getAllOrders);
router.put('/admin/:id/status', auth, adminAuth, orderController.updateOrderStatus);

module.exports = router;
