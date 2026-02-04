const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');

// 公开接口（不需要认证）
router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);

// 管理员接口（需要认证和管理员权限）
router.post('/', auth, adminAuth, productController.createProduct);
router.put('/:id', auth, adminAuth, productController.updateProduct);
router.delete('/:id', auth, adminAuth, productController.deleteProduct);
router.put('/:id/status', auth, adminAuth, productController.updateProductStatus);
router.put('/:id/stock', auth, adminAuth, productController.updateProductStock);

module.exports = router;
