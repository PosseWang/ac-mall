const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');

// 公开接口（不需要认证）
router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategoryById);

// 管理员接口（需要认证和管理员权限）
router.post('/', auth, adminAuth, categoryController.createCategory);
router.put('/:id', auth, adminAuth, categoryController.updateCategory);
router.delete('/:id', auth, adminAuth, categoryController.deleteCategory);

module.exports = router;
