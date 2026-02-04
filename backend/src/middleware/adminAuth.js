const Response = require('../utils/response');

/**
 * 管理员权限验证中间件
 * 必须在auth中间件之后使用
 */
const adminAuth = (req, res, next) => {
  if (!req.user) {
    return Response.unauthorized(res, '未认证');
  }

  if (req.user.role !== 'admin') {
    return Response.forbidden(res, '需要管理员权限');
  }

  next();
};

module.exports = adminAuth;
