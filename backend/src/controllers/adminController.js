const database = require('../config/database');
const Response = require('../utils/response');

/**
 * 获取用户列表（分页、搜索）
 */
exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, keyword = '', role = '' } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    let params = [];

    // 关键词搜索（用户名）
    if (keyword) {
      whereClause += ' AND username LIKE ?';
      params.push(`%${keyword}%`);
    }

    // 角色筛选
    if (role) {
      whereClause += ' AND role = ?';
      params.push(role);
    }

    // 获取总数
    const countResult = await database.get(
      `SELECT COUNT(*) as total FROM users ${whereClause}`,
      params
    );
    const total = countResult.total;

    // 获取用户列表
    const users = await database.all(
      `SELECT id, username, email, phone, role, points, status, created_at
       FROM users ${whereClause}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    Response.success(res, {
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    next(error);
  }
};

/**
 * 获取用户详情
 */
exports.getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await database.get(
      `SELECT id, username, email, phone, role, points, status, created_at
       FROM users WHERE id = ?`,
      [id]
    );

    if (!user) {
      return Response.notFound(res, '用户不存在');
    }

    // 获取用户的积分历史（最近10条）
    const pointsHistory = await database.all(
      `SELECT * FROM point_history
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 10`,
      [id]
    );

    // 获取用户的订单统计
    const orderStats = await database.get(
      `SELECT
        COUNT(*) as total_orders,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_orders,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_orders,
        SUM(total_points) as total_points_spent
       FROM orders WHERE user_id = ?`,
      [id]
    );

    Response.success(res, {
      user,
      pointsHistory,
      orderStats
    });
  } catch (error) {
    console.error('Get user detail error:', error);
    next(error);
  }
};

/**
 * 调整用户积分
 */
exports.adjustUserPoints = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { points, reason } = req.body;

    if (!points || points === 0) {
      return Response.badRequest(res, '请输入有效的积分数值');
    }

    if (!reason) {
      return Response.badRequest(res, '请输入调整原因');
    }

    // 检查用户是否存在
    const user = await database.get('SELECT * FROM users WHERE id = ?', [id]);
    if (!user) {
      return Response.notFound(res, '用户不存在');
    }

    // 检查积分是否足够（如果扣除积分）
    if (points < 0 && user.points < Math.abs(points)) {
      return Response.badRequest(res, '用户积分不足');
    }

    await database.run('BEGIN TRANSACTION');

    try {
      // 更新用户积分
      const newPoints = user.points + parseInt(points);
      await database.run(
        'UPDATE users SET points = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newPoints, id]
      );

      // 记录积分历史
      await database.run(
        `INSERT INTO point_history (user_id, type, points, balance, source)
         VALUES (?, ?, ?, ?, ?)`,
        [
          id,
          points > 0 ? 'admin_add' : 'admin_deduct',
          Math.abs(points),
          newPoints,
          reason
        ]
      );

      await database.run('COMMIT');

      Response.success(res, {
        oldPoints: user.points,
        newPoints,
        change: points
      }, '积分调整成功');
    } catch (error) {
      await database.run('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Adjust user points error:', error);
    next(error);
  }
};

/**
 * 更新用户状态（启用/禁用）
 */
exports.updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (status !== 'active' && status !== 'inactive') {
      return Response.badRequest(res, '无效的状态值');
    }

    // 检查用户是否存在
    const user = await database.get('SELECT * FROM users WHERE id = ?', [id]);
    if (!user) {
      return Response.notFound(res, '用户不存在');
    }

    // 不能禁用当前登录的管理员
    if (req.user.id === parseInt(id)) {
      return Response.badRequest(res, '不能禁用自己的账号');
    }

    await database.run(
      'UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, id]
    );

    Response.success(res, null, status === 'active' ? '用户已启用' : '用户已禁用');
  } catch (error) {
    console.error('Update user status error:', error);
    next(error);
  }
};

/**
 * 获取统计数据
 */
exports.getStatistics = async (req, res, next) => {
  try {
    const { type } = req.params;

    switch (type) {
      case 'sales':
        // 销售统计
        const salesData = await database.all(
          `SELECT
            strftime('%m-%d', created_at) as date,
            COUNT(*) as order_count,
            SUM(total_points) as total_points
           FROM orders
           WHERE status IN ('completed', 'shipped', 'processing')
           GROUP BY strftime('%m-%d', created_at)
           ORDER BY date ASC
           LIMIT 30`
        );

        // 订单状态分布
        const statusDistribution = await database.all(
          `SELECT status, COUNT(*) as count, SUM(total_points) as total_points
           FROM orders
           GROUP BY status`
        );

        Response.success(res, {
          dailySales: salesData,
          statusDistribution
        });
        break;

      case 'users':
        // 用户统计
        const userStats = await database.get(
          `SELECT
            COUNT(*) as total_users,
            SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END) as regular_users,
            SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admin_users,
            SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_users,
            SUM(points) as total_points
           FROM users`
        );

        // 最近注册用户
        const recentUsers = await database.all(
          `SELECT id, username, email, created_at
           FROM users
           ORDER BY created_at DESC
           LIMIT 10`
        );

        Response.success(res, {
          userStats,
          recentUsers
        });
        break;

      case 'points':
        // 积分统计
        const pointsStats = await database.all(
          `SELECT
            type,
            COUNT(*) as count,
            SUM(points) as total_points
           FROM point_history
           GROUP BY type`
        );

        // 积分变化趋势（最近30天）
        const pointsTrend = await database.all(
          `SELECT
            strftime('%m-%d', created_at) as date,
            SUM(CASE WHEN points > 0 THEN points ELSE 0 END) as earned,
            SUM(CASE WHEN points < 0 THEN ABS(points) ELSE 0 END) as spent
           FROM point_history
           GROUP BY strftime('%m-%d', created_at)
           ORDER BY date ASC
           LIMIT 30`
        );

        Response.success(res, {
          pointsStats,
          pointsTrend
        });
        break;

      default:
        Response.badRequest(res, '无效的统计类型');
    }
  } catch (error) {
    console.error('Get statistics error:', error);
    next(error);
  }
};

/**
 * 删除用户（软删除，仅禁用）
 */
exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    // 检查用户是否存在
    const user = await database.get('SELECT * FROM users WHERE id = ?', [id]);
    if (!user) {
      return Response.notFound(res, '用户不存在');
    }

    // 不能删除自己
    if (req.user.id === parseInt(id)) {
      return Response.badRequest(res, '不能删除自己的账号');
    }

    // 检查是否有未完成的订单
    const pendingOrder = await database.get(
      'SELECT id FROM orders WHERE user_id = ? AND status NOT IN ("completed", "cancelled")',
      [id]
    );

    if (pendingOrder) {
      return Response.badRequest(res, '该用户有未完成的订单，无法删除');
    }

    // 软删除：禁用账号
    await database.run(
      'UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['inactive', id]
    );

    Response.success(res, null, '用户已删除');
  } catch (error) {
    console.error('Delete user error:', error);
    next(error);
  }
};
