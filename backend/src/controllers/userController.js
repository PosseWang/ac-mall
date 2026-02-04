const database = require('../config/database');
const Response = require('../utils/response');

/**
 * 获取用户个人信息
 */
exports.getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const user = await database.get(
      `SELECT id, username, email, phone, role, points, status, created_at
       FROM users WHERE id = ?`,
      [userId]
    );

    if (!user) {
      return Response.notFound(res, '用户不存在');
    }

    Response.success(res, user);
  } catch (error) {
    console.error('Get profile error:', error);
    next(error);
  }
};

/**
 * 更新用户个人信息
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { email, phone } = req.body;

    // 构建更新字段
    const updates = [];
    const params = [];

    if (email !== undefined) {
      updates.push('email = ?');
      params.push(email);
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      params.push(phone);
    }

    if (updates.length === 0) {
      return Response.badRequest(res, '没有要更新的字段');
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(userId);

    await database.run(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    // 获取更新后的用户信息
    const user = await database.get(
      `SELECT id, username, email, phone, role, points, status, created_at
       FROM users WHERE id = ?`,
      [userId]
    );

    Response.success(res, user, '个人信息更新成功');
  } catch (error) {
    console.error('Update profile error:', error);
    next(error);
  }
};

/**
 * 获取用户积分历史
 */
exports.getPointsHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    // 获取总数
    const countResult = await database.get(
      'SELECT COUNT(*) as total FROM point_history WHERE user_id = ?',
      [userId]
    );
    const total = countResult.total;

    // 获取积分历史
    const history = await database.all(
      `SELECT * FROM point_history
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, parseInt(limit), offset]
    );

    Response.success(res, {
      history,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total
      }
    });
  } catch (error) {
    console.error('Get points history error:', error);
    next(error);
  }
};

/**
 * 修改密码
 */
exports.changePassword = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { old_password, new_password } = req.body;

    if (!old_password || !new_password) {
      return Response.badRequest(res, '请输入旧密码和新密码');
    }

    if (new_password.length < 6) {
      return Response.badRequest(res, '新密码长度至少为6位');
    }

    // 获取用户信息
    const user = await database.get(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      return Response.notFound(res, '用户不存在');
    }

    // 验证旧密码
    const bcrypt = require('bcryptjs');
    const isPasswordValid = await bcrypt.compare(old_password, user.password);

    if (!isPasswordValid) {
      return Response.badRequest(res, '旧密码错误');
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(new_password, 10);

    // 更新密码
    await database.run(
      'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [hashedPassword, userId]
    );

    Response.success(res, null, '密码修改成功');
  } catch (error) {
    console.error('Change password error:', error);
    next(error);
  }
};

/**
 * 获取用户收货地址列表
 */
exports.getAddresses = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const addresses = await database.all(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC',
      [userId]
    );

    // 将 is_default 转换为布尔值
    const processedAddresses = addresses.map(addr => ({
      ...addr,
      is_default: !!addr.is_default
    }));

    Response.success(res, processedAddresses);
  } catch (error) {
    console.error('Get addresses error:', error);
    next(error);
  }
};

/**
 * 获取收货地址详情
 */
exports.getAddressById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const address = await database.get(
      'SELECT * FROM addresses WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (!address) {
      return Response.notFound(res, '收货地址不存在');
    }

    Response.success(res, address);
  } catch (error) {
    console.error('Get address detail error:', error);
    next(error);
  }
};

/**
 * 添加收货地址
 */
exports.createAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      receiver_name,
      phone,
      province,
      city,
      district,
      detail,
      is_default
    } = req.body;

    // 验证必填字段
    if (!receiver_name || !phone || !province || !city || !district || !detail) {
      return Response.badRequest(res, '请填写完整的收货地址信息');
    }

    // 如果设置为默认地址，先取消其他默认地址
    if (is_default) {
      await database.run(
        'UPDATE addresses SET is_default = 0 WHERE user_id = ?',
        [userId]
      );
    }

    const result = await database.run(
      `INSERT INTO addresses (user_id, receiver_name, phone, province, city, district, detail, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, receiver_name, phone, province, city, district, detail, is_default ? 1 : 0]
    );

    // 获取新创建的地址
    const address = await database.get(
      'SELECT * FROM addresses WHERE id = ?',
      [result.lastID]
    );

    // 将 is_default 转换为布尔值
    if (address) {
      address.is_default = !!address.is_default;
    }

    Response.success(res, address, '收货地址添加成功', 201);
  } catch (error) {
    console.error('Create address error:', error);
    next(error);
  }
};

/**
 * 更新收货地址
 */
exports.updateAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const {
      receiver_name,
      phone,
      province,
      city,
      district,
      detail,
      is_default
    } = req.body;

    // 检查地址是否存在
    const address = await database.get(
      'SELECT * FROM addresses WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (!address) {
      return Response.notFound(res, '收货地址不存在');
    }

    // 如果设置为默认地址，先取消其他默认地址
    if (is_default) {
      await database.run(
        'UPDATE addresses SET is_default = 0 WHERE user_id = ? AND id != ?',
        [userId, id]
      );
    }

    // 构建更新字段
    const updates = [];
    const params = [];

    if (receiver_name !== undefined) {
      updates.push('receiver_name = ?');
      params.push(receiver_name);
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      params.push(phone);
    }
    if (province !== undefined) {
      updates.push('province = ?');
      params.push(province);
    }
    if (city !== undefined) {
      updates.push('city = ?');
      params.push(city);
    }
    if (district !== undefined) {
      updates.push('district = ?');
      params.push(district);
    }
    if (detail !== undefined) {
      updates.push('detail = ?');
      params.push(detail);
    }
    if (is_default !== undefined) {
      updates.push('is_default = ?');
      params.push(is_default ? 1 : 0);
    }

    if (updates.length === 0) {
      return Response.badRequest(res, '没有要更新的字段');
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    await database.run(
      `UPDATE addresses SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    // 获取更新后的地址
    const updatedAddress = await database.get(
      'SELECT * FROM addresses WHERE id = ?',
      [id]
    );

    // 将 is_default 转换为布尔值
    if (updatedAddress) {
      updatedAddress.is_default = !!updatedAddress.is_default;
    }

    Response.success(res, updatedAddress, '收货地址更新成功');
  } catch (error) {
    console.error('Update address error:', error);
    next(error);
  }
};

/**
 * 删除收货地址
 */
exports.deleteAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // 检查地址是否存在
    const address = await database.get(
      'SELECT * FROM addresses WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (!address) {
      return Response.notFound(res, '收货地址不存在');
    }

    // 检查是否有未完成的订单使用此地址
    const order = await database.get(
      'SELECT id FROM orders WHERE address_id = ? AND status NOT IN ("completed", "cancelled")',
      [id]
    );

    if (order) {
      return Response.badRequest(res, '该地址有未完成的订单，无法删除');
    }

    await database.run('DELETE FROM addresses WHERE id = ?', [id]);

    Response.success(res, null, '收货地址删除成功');
  } catch (error) {
    console.error('Delete address error:', error);
    next(error);
  }
};

/**
 * 设置默认地址
 */
exports.setDefaultAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // 检查地址是否存在
    const address = await database.get(
      'SELECT * FROM addresses WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (!address) {
      return Response.notFound(res, '收货地址不存在');
    }

    // 取消其他默认地址
    await database.run(
      'UPDATE addresses SET is_default = 0 WHERE user_id = ?',
      [userId]
    );

    // 设置当前地址为默认
    await database.run(
      'UPDATE addresses SET is_default = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );

    Response.success(res, null, '默认地址设置成功');
  } catch (error) {
    console.error('Set default address error:', error);
    next(error);
  }
};
