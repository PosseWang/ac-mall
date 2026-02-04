const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');
const Response = require('../utils/response');

/**
 * JWT认证中间件
 */
const auth = (req, res, next) => {
  try {
    // 从请求头获取token
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return Response.unauthorized(res, '未提供认证令牌');
    }

    const token = authHeader.substring(7); // 移除 "Bearer " 前缀

    // 验证token
    const decoded = jwt.verify(token, jwtConfig.secret);
    
    // 将用户信息附加到请求对象
    req.user = {
      id: decoded.userId,
      username: decoded.username,
      role: decoded.role
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return Response.unauthorized(res, 'Token无效');
    }
    if (error.name === 'TokenExpiredError') {
      return Response.unauthorized(res, 'Token已过期');
    }
    return Response.unauthorized(res, '认证失败');
  }
};

module.exports = auth;
