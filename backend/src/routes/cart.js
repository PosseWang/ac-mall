const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const auth = require('../middleware/auth');

// 所有购物车路由都需要用户认证
router.use(auth);

// 获取购物车
router.get('/', cartController.getCart);

// 添加商品到购物车
router.post('/', cartController.addToCart);

// 更新购物车商品数量
router.put('/:id', cartController.updateCartItem);

// 删除购物车商品
router.delete('/:id', cartController.removeFromCart);

// 清空购物车
router.delete('/', cartController.clearCart);

// 批量删除购物车商品
router.post('/batch-remove', cartController.batchRemove);

module.exports = router;
