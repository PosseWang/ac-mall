/**
 * 统一响应格式工具
 */

class Response {
  static success(res, data = null, message = '操作成功', statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data
    });
  }

  static error(res, message = '操作失败', statusCode = 400, error = null) {
    const response = {
      success: false,
      message
    };
    
    if (error) {
      response.error = error;
    }

    return res.status(statusCode).json(response);
  }

  static unauthorized(res, message = '未授权访问') {
    return this.error(res, message, 401);
  }

  static forbidden(res, message = '无权限访问') {
    return this.error(res, message, 403);
  }

  static notFound(res, message = '资源不存在') {
    return this.error(res, message, 404);
  }

  static badRequest(res, message = '请求参数错误') {
    return this.error(res, message, 400);
  }

  static serverError(res, message = '服务器错误', error = null) {
    return this.error(res, message, 500, error);
  }
}

module.exports = Response;
