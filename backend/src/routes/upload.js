const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/uploadController');
const upload = require('../middleware/upload');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');

// 上传单个图片 (需要管理员权限)
router.post('/image', auth, adminAuth, upload.single('image'), uploadController.uploadImage);

// 上传多个图片 (需要管理员权限)
router.post('/images', auth, adminAuth, upload.array('images', 5), uploadController.uploadImages);

// 删除图片 (需要管理员权限)
router.delete('/image/:filename', auth, adminAuth, uploadController.deleteImage);

module.exports = router;
