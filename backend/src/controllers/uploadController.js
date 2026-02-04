const Response = require('../utils/response');
const path = require('path');

// 上传单个图片
exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return Response.badRequest(res, '请选择要上传的图片');
    }

    // 返回图片访问URL
    const imageUrl = `/uploads/products/${req.file.filename}`;
    
    Response.success(res, {
      url: imageUrl,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype
    }, '图片上传成功');
  } catch (error) {
    console.error('Upload error:', error);
    Response.serverError(res, '图片上传失败: ' + error.message);
  }
};

// 上传多个图片
exports.uploadImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return Response.badRequest(res, '请选择要上传的图片');
    }

    // 返回所有图片的访问URL
    const images = req.files.map(file => ({
      url: `/uploads/products/${file.filename}`,
      filename: file.filename,
      size: file.size,
      mimetype: file.mimetype
    }));
    
    Response.success(res, images, '图片上传成功');
  } catch (error) {
    console.error('Upload error:', error);
    Response.serverError(res, '图片上传失败: ' + error.message);
  }
};

// 删除图片
exports.deleteImage = async (req, res) => {
  try {
    const { filename } = req.params;
    const fs = require('fs').promises;
    const filePath = path.join(__dirname, '../../uploads/products', filename);

    // 检查文件是否存在
    try {
      await fs.access(filePath);
      await fs.unlink(filePath);
      Response.success(res, null, '图片删除成功');
    } catch (error) {
      Response.notFound(res, '图片不存在或已被删除');
    }
  } catch (error) {
    console.error('Delete error:', error);
    Response.serverError(res, '图片删除失败: ' + error.message);
  }
};
