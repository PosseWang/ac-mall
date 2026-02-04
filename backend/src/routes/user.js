const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');

// 所有路由都需要用户认证
router.use(auth);

// 用户个人中心路由
router.get('/profile', userController.getProfile);
router.put('/profile', userController.updateProfile);
router.put('/change-password', userController.changePassword);

// 积分历史路由
router.get('/points/history', userController.getPointsHistory);

// 收货地址路由
router.get('/addresses', userController.getAddresses);
router.get('/addresses/:id', userController.getAddressById);
router.post('/addresses', userController.createAddress);
router.put('/addresses/:id', userController.updateAddress);
router.delete('/addresses/:id', userController.deleteAddress);
router.put('/addresses/:id/default', userController.setDefaultAddress);

module.exports = router;
