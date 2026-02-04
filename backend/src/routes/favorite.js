const express = require('express');
const router = express.Router();
const favoriteController = require('../controllers/favoriteController');
const auth = require('../middleware/auth');

// 所有路由都需要用户认证
router.use(auth);

// 收藏管理路由
router.get('/', favoriteController.getFavorites);
router.post('/', favoriteController.addFavorite);
router.delete('/:product_id', favoriteController.removeFavorite);
router.get('/check/:product_id', favoriteController.checkFavorite);
router.delete('/', favoriteController.clearFavorites);

module.exports = router;
