const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const database = require('../config/database');
const jwtConfig = require('../config/jwt');
const Response = require('../utils/response');

/**
 * 生成JWT Token
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      userId: user.id,
      username: user.username,
      role: user.role
    },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
  );
};

/**
 * 用户登录
 */
exports.userLogin = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    // 验证输入
    if (!username || !password) {
      return Response.error(res, '用户名和密码不能为空', 400);
    }

    // 查询用户
    const user = await database.get(
      'SELECT * FROM users WHERE username = ? AND role = ?',
      [username, 'user']
    );

    if (!user) {
      return Response.error(res, '用户名或密码错误', 401);
    }

    // 检查用户状态
    if (user.status !== 'active') {
      return Response.error(res, '账号已被禁用', 403);
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return Response.error(res, '用户名或密码错误', 401);
    }

    // 生成token
    const token = generateToken(user);

    // 返回用户信息（不包含密码）
    const userInfo = {
      id: user.id,
      username: user.username,
      email: user.email,
      phone: user.phone,
      role: user.role,
      points: user.points,
      avatar: user.avatar,
      created_at: user.created_at
    };

    Response.success(res, {
      token,
      user: userInfo
    }, '登录成功');
  } catch (error) {
    next(error);
  }
};

/**
 * 管理员登录
 */
exports.adminLogin = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    // 验证输入
    if (!username || !password) {
      return Response.error(res, '用户名和密码不能为空', 400);
    }

    // 查询管理员
    const admin = await database.get(
      'SELECT * FROM users WHERE username = ? AND role = ?',
      [username, 'admin']
    );

    if (!admin) {
      return Response.error(res, '用户名或密码错误', 401);
    }

    // 检查账号状态
    if (admin.status !== 'active') {
      return Response.error(res, '账号已被禁用', 403);
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, admin.password);
    if (!isPasswordValid) {
      return Response.error(res, '用户名或密码错误', 401);
    }

    // 生成token
    const token = generateToken(admin);

    // 返回管理员信息（不包含密码）
    const adminInfo = {
      id: admin.id,
      username: admin.username,
      email: admin.email,
      role: admin.role,
      created_at: admin.created_at
    };

    Response.success(res, {
      token,
      user: adminInfo
    }, '登录成功');
  } catch (error) {
    next(error);
  }
};

/**
 * 获取当前用户信息
 */
exports.getCurrentUser = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // 查询用户
    const user = await database.get(
      'SELECT id, username, email, phone, role, points, avatar, status, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      return Response.notFound(res, '用户不存在');
    }

    Response.success(res, user, '获取成功');
  } catch (error) {
    next(error);
  }
};

/**
 * 登出（客户端处理，这里只是一个占位接口）
 */
exports.logout = async (req, res, next) => {
  try {
    // JWT是无状态的，登出主要在客户端删除token
    // 如果需要黑名单机制，可以在这里实现
    Response.success(res, null, '登出成功');
  } catch (error) {
    next(error);
  }
};
