const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const auth = require('../middleware/auth');

// 所有路由都需要用户认证（除了获取评价列表）
// 获取商品评价列表不需要登录
router.get('/product/:product_id', reviewController.getReviews);

// 以下路由需要用户认证
router.use(auth);

// 用户评价路由
router.post('/product/:product_id', reviewController.createReview);
router.put('/:id', reviewController.updateReview);
router.delete('/:id', reviewController.deleteReview);

// 获取用户评价历史
router.get('/my-reviews', reviewController.getUserReviews);

module.exports = router;
