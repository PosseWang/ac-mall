const database = require('../config/database');
const Response = require('../utils/response');

/**
 * 添加商品收藏
 */
exports.addFavorite = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { product_id } = req.body;

    if (!product_id) {
      return Response.badRequest(res, '商品ID不能为空');
    }

    // 检查商品是否存在
    const product = await database.get(
      'SELECT id FROM products WHERE id = ?',
      [product_id]
    );

    if (!product) {
      return Response.notFound(res, '商品不存在');
    }

    // 检查是否已收藏
    const existing = await database.get(
      'SELECT * FROM favorites WHERE user_id = ? AND product_id = ?',
      [userId, product_id]
    );

    if (existing) {
      return Response.success(res, null, '已收藏该商品');
    }

    // 添加收藏
    await database.run(
      'INSERT INTO favorites (user_id, product_id) VALUES (?, ?)',
      [userId, product_id]
    );

    Response.success(res, null, '收藏成功', 201);
  } catch (error) {
    console.error('Add favorite error:', error);
    next(error);
  }
};

/**
 * 取消商品收藏
 */
exports.removeFavorite = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { product_id } = req.params;

    // 检查收藏是否存在
    const favorite = await database.get(
      'SELECT * FROM favorites WHERE user_id = ? AND product_id = ?',
      [userId, product_id]
    );

    if (!favorite) {
      return Response.notFound(res, '收藏记录不存在');
    }

    // 删除收藏
    await database.run(
      'DELETE FROM favorites WHERE user_id = ? AND product_id = ?',
      [userId, product_id]
    );

    Response.success(res, null, '取消收藏成功');
  } catch (error) {
    console.error('Remove favorite error:', error);
    next(error);
  }
};

/**
 * 获取用户收藏列表
 */
exports.getFavorites = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    // 获取总数
    const countResult = await database.get(
      'SELECT COUNT(*) as total FROM favorites WHERE user_id = ?',
      [userId]
    );
    const total = countResult.total;

    // 获取收藏列表（含商品信息）
    const favorites = await database.all(
      `SELECT
        f.id as favorite_id,
        f.created_at as favorite_time,
        p.id,
        p.name,
        p.description,
        p.points,
        p.stock,
        p.image_url,
        p.status,
        p.sales,
        c.id as category_id,
        c.name as category_name
       FROM favorites f
       INNER JOIN products p ON f.product_id = p.id
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, parseInt(limit), offset]
    );

    Response.success(res, {
      favorites,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total
      }
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    next(error);
  }
};

/**
 * 检查商品是否已收藏
 */
exports.checkFavorite = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { product_id } = req.params;

    const favorite = await database.get(
      'SELECT * FROM favorites WHERE user_id = ? AND product_id = ?',
      [userId, product_id]
    );

    Response.success(res, {
      isFavorite: !!favorite
    });
  } catch (error) {
    console.error('Check favorite error:', error);
    next(error);
  }
};

/**
 * 清空收藏列表
 */
exports.clearFavorites = async (req, res, next) => {
  try {
    const userId = req.user.id;

    await database.run(
      'DELETE FROM favorites WHERE user_id = ?',
      [userId]
    );

    Response.success(res, null, '收藏列表已清空');
  } catch (error) {
    console.error('Clear favorites error:', error);
    next(error);
  }
};
