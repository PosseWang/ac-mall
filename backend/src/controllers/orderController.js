const database = require('../config/database');
const Response = require('../utils/response');

/**
 * 生成订单号
 */
const generateOrderNo = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  const second = String(now.getSeconds()).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  return `ORD${year}${month}${day}${hour}${minute}${second}${random}`;
};

/**
 * 创建订单
 */
exports.createOrder = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { address_id, items, remark } = req.body;

    // 验证参数
    if (!items || !Array.isArray(items) || items.length === 0) {
      return Response.badRequest(res, '请选择要购买的商品');
    }

    if (!address_id) {
      return Response.badRequest(res, '请选择收货地址');
    }

    // 验证收货地址是否存在且属于当前用户
    const address = await database.get(
      'SELECT * FROM addresses WHERE id = ? AND user_id = ?',
      [address_id, userId]
    );

    if (!address) {
      return Response.badRequest(res, '收货地址不存在');
    }

    // 获取购物车商品信息并验证
    const productIds = items.map(item => item.product_id);
    const placeholders = productIds.map(() => '?').join(',');

    const products = await database.all(
      `SELECT id, name, points, stock, status FROM products WHERE id IN (${placeholders})`,
      productIds
    );

    const productMap = new Map(products.map(p => [p.id, p]));

    // 验证商品并计算总积分
    let totalPoints = 0;
    const orderItems = [];

    for (const item of items) {
      const product = productMap.get(item.product_id);

      if (!product) {
        return Response.notFound(res, `商品ID ${item.product_id} 不存在`);
      }

      if (product.status !== 'active') {
        return Response.badRequest(res, `商品 "${product.name}" 已下架`);
      }

      if (product.stock < item.quantity) {
        return Response.badRequest(res, `商品 "${product.name}" 库存不足`);
      }

      const subtotal = product.points * item.quantity;
      totalPoints += subtotal;

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        points: product.points,
        subtotal_points: subtotal
      });
    }

    // 获取用户积分
    const user = await database.get(
      'SELECT points FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      return Response.notFound(res, '用户不存在');
    }

    if (user.points < totalPoints) {
      return Response.badRequest(res, '积分不足');
    }

    // 生成订单号
    const orderNo = generateOrderNo();

    // 创建订单（使用事务）
    await database.run('BEGIN TRANSACTION');

    try {
      // 插入订单
      const orderResult = await database.run(
        `INSERT INTO orders (order_no, user_id, total_points, status, address_id, remark)
         VALUES (?, ?, ?, 'pending', ?, ?)`,
        [orderNo, userId, totalPoints, address_id, remark || '']
      );

      const orderId = orderResult.lastID;

      // 插入订单明细
      for (const item of orderItems) {
        await database.run(
          `INSERT INTO order_items (order_id, product_id, product_name, quantity, points, subtotal_points)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [orderId, item.product_id, item.product_name, item.quantity, item.points, item.subtotal_points]
        );

        // 扣减库存
        await database.run(
          'UPDATE products SET stock = stock - ?, sales = sales + ? WHERE id = ?',
          [item.quantity, item.quantity, item.product_id]
        );
      }

      // 扣减用户积分
      await database.run(
        'UPDATE users SET points = points - ? WHERE id = ?',
        [totalPoints, userId]
      );

      // 记录积分历史
      await database.run(
        `INSERT INTO point_history (user_id, type, points, balance, source, order_id)
         VALUES (?, 'spend', ?, ?, '订单消费', ?)`,
        [userId, -totalPoints, user.points - totalPoints, orderId]
      );

      // 清空购物车中的已购买商品
      const cartItemIds = items.map(item => item.cart_item_id).filter(id => id);
      if (cartItemIds.length > 0) {
        const placeholders = cartItemIds.map(() => '?').join(',');
        await database.run(
          `DELETE FROM cart_items WHERE id IN (${placeholders}) AND user_id = ?`,
          [...cartItemIds, userId]
        );
      }

      await database.run('COMMIT');

      // 获取创建的订单详情
      const order = await database.get(
        'SELECT * FROM orders WHERE id = ?',
        [orderId]
      );

      Response.success(res, {
        id: order.id,
        order_no: order.order_no,
        total_points: totalPoints,
        status: order.status
      }, '订单创建成功', 201);

    } catch (error) {
      await database.run('ROLLBACK');
      throw error;
    }

  } catch (error) {
    console.error('Create order error:', error);
    next(error);
  }
};

/**
 * 获取用户订单列表
 */
exports.getUserOrders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      page = 1,
      limit = 10,
      status
    } = req.query;

    const offset = (page - 1) * limit;

    // 构建查询条件
    let whereClause = 'WHERE o.user_id = ?';
    let params = [userId];

    if (status) {
      whereClause += ' AND o.status = ?';
      params.push(status);
    }

    // 查询订单列表
    const orders = await database.all(`
      SELECT
        o.*,
        a.receiver_name,
        a.phone,
        a.province,
        a.city,
        a.district,
        a.detail as address_detail
      FROM orders o
      LEFT JOIN addresses a ON o.address_id = a.id
      ${whereClause}
      ORDER BY o.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    // 获取每个订单的商品明细
    for (const order of orders) {
      const items = await database.all(
        'SELECT * FROM order_items WHERE order_id = ?',
        [order.id]
      );
      order.items = items;
    }

    // 查询总数
    const countResult = await database.get(
      `SELECT COUNT(*) as total FROM orders o ${whereClause}`,
      params
    );

    Response.success(res, {
      orders,
      total: countResult.total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(countResult.total / limit)
    });

  } catch (error) {
    console.error('Get user orders error:', error);
    next(error);
  }
};

/**
 * 获取订单详情
 */
exports.getOrderById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // 获取订单信息
    const order = await database.get(`
      SELECT
        o.*,
        a.receiver_name,
        a.phone,
        a.province,
        a.city,
        a.district,
        a.detail as address_detail
      FROM orders o
      LEFT JOIN addresses a ON o.address_id = a.id
      WHERE o.id = ? AND o.user_id = ?
    `, [id, userId]);

    if (!order) {
      return Response.notFound(res, '订单不存在');
    }

    // 获取订单明细
    const items = await database.all(
      'SELECT * FROM order_items WHERE order_id = ?',
      [id]
    );

    order.items = items;

    Response.success(res, order);

  } catch (error) {
    console.error('Get order detail error:', error);
    next(error);
  }
};

/**
 * 取消订单
 */
exports.cancelOrder = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // 获取订单信息
    const order = await database.get(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (!order) {
      return Response.notFound(res, '订单不存在');
    }

    if (order.status !== 'pending') {
      return Response.badRequest(res, '只有待处理的订单才能取消');
    }

    // 获取订单明细
    const items = await database.all(
      'SELECT * FROM order_items WHERE order_id = ?',
      [id]
    );

    // 使用事务处理
    await database.run('BEGIN TRANSACTION');

    try {
      // 恢复库存
      for (const item of items) {
        await database.run(
          'UPDATE products SET stock = stock + ?, sales = sales - ? WHERE id = ?',
          [item.quantity, item.quantity, item.product_id]
        );
      }

      // 返还积分
      await database.run(
        'UPDATE users SET points = points + ? WHERE id = ?',
        [order.total_points, userId]
      );

      // 记录积分历史
      const user = await database.get(
        'SELECT points FROM users WHERE id = ?',
        [userId]
      );

      await database.run(
        `INSERT INTO point_history (user_id, type, points, balance, source, order_id)
         VALUES (?, 'refund', ?, ?, '订单取消退款', ?)`,
        [userId, order.total_points, user.points, id]
      );

      // 更新订单状态
      await database.run(
        "UPDATE orders SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [id]
      );

      await database.run('COMMIT');

      Response.success(res, null, '订单已取消');

    } catch (error) {
      await database.run('ROLLBACK');
      throw error;
    }

  } catch (error) {
    console.error('Cancel order error:', error);
    next(error);
  }
};

/**
 * 管理员获取所有订单列表
 */
exports.getAllOrders = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      user_id,
      order_no
    } = req.query;

    const offset = (page - 1) * limit;

    // 构建查询条件
    let whereConditions = [];
    let params = [];

    if (status) {
      whereConditions.push("o.status = ?");
      params.push(status);
    }

    if (user_id) {
      whereConditions.push("o.user_id = ?");
      params.push(user_id);
    }

    if (order_no) {
      whereConditions.push("o.order_no LIKE ?");
      params.push(`%${order_no}%`);
    }

    const whereClause = whereConditions.length > 0
      ? 'WHERE ' + whereConditions.join(' AND ')
      : '';

    // 查询订单列表
    const orders = await database.all(`
      SELECT
        o.*,
        u.username,
        a.receiver_name,
        a.phone
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      LEFT JOIN addresses a ON o.address_id = a.id
      ${whereClause}
      ORDER BY o.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    // 获取每个订单的商品明细
    for (const order of orders) {
      const items = await database.all(
        'SELECT * FROM order_items WHERE order_id = ?',
        [order.id]
      );
      order.items = items;
    }

    // 查询总数
    const countResult = await database.get(
      `SELECT COUNT(*) as total FROM orders o ${whereClause}`,
      params
    );

    Response.success(res, {
      orders,
      total: countResult.total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(countResult.total / limit)
    });

  } catch (error) {
    console.error('Get all orders error:', error);
    next(error);
  }
};

/**
 * 管理员更新订单状态
 */
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'processing', 'shipped', 'completed', 'cancelled'];

    if (!status || !validStatuses.includes(status)) {
      return Response.badRequest(res, '无效的订单状态');
    }

    // 检查订单是否存在
    const order = await database.get(
      'SELECT * FROM orders WHERE id = ?',
      [id]
    );

    if (!order) {
      return Response.notFound(res, '订单不存在');
    }

    // 更新订单状态
    await database.run(
      "UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [status, id]
    );

    Response.success(res, { status }, '订单状态已更新');

  } catch (error) {
    console.error('Update order status error:', error);
    next(error);
  }
};
