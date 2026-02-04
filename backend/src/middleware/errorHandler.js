const Response = require('../utils/response');

/**
 * 全局错误处理中间件
 */
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // JWT错误处理
  if (err.name === 'JsonWebTokenError') {
    return Response.unauthorized(res, 'Token无效');
  }

  if (err.name === 'TokenExpiredError') {
    return Response.unauthorized(res, 'Token已过期');
  }

  // 数据库错误
  if (err.code && err.code.startsWith('SQLITE')) {
    return Response.serverError(res, '数据库操作失败', err.message);
  }

  // 默认错误
  const statusCode = err.statusCode || 500;
  const message = err.message || '服务器内部错误';
  
  return Response.error(res, message, statusCode, process.env.NODE_ENV === 'development' ? err.stack : undefined);
};

module.exports = errorHandler;
