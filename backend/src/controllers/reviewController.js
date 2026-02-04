const database = require('../config/database');
const Response = require('../utils/response');

/**
 * 获取商品评价列表
 */
exports.getReviews = async (req, res, next) => {
  try {
    const { product_id } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    // 获取总数
    const countResult = await database.get(
      'SELECT COUNT(*) as total FROM reviews WHERE product_id = ?',
      [product_id]
    );
    const total = countResult.total;

    // 获取评价列表
    const reviews = await database.all(
      `SELECT
        r.*,
        u.username,
        u.avatar
       FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.product_id = ?
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [product_id, parseInt(limit), offset]
    );

    // 计算平均评分
    const avgRating = await database.get(
      'SELECT AVG(rating) as avg_rating FROM reviews WHERE product_id = ?',
      [product_id]
    );

    Response.success(res, {
      reviews,
      avgRating: avgRating.avg_rating ? parseFloat(avgRating.avg_rating.toFixed(1)) : 0,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total
      }
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    next(error);
  }
};

/**
 * 创建商品评价
 */
exports.createReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { product_id } = req.params;
    const { rating, content } = req.body;

    // 验证评分
    if (!rating || rating < 1 || rating > 5) {
      return Response.badRequest(res, '评分必须在1-5之间');
    }

    if (!content || content.trim().length === 0) {
      return Response.badRequest(res, '评价内容不能为空');
    }

    // 检查用户是否购买过该商品
    const hasPurchased = await database.get(
      `SELECT o.id FROM orders o
       INNER JOIN order_items oi ON o.id = oi.order_id
       WHERE o.user_id = ? AND oi.product_id = ? AND o.status IN ('completed', 'shipped')
       LIMIT 1`,
      [userId, product_id]
    );

    if (!hasPurchased) {
      return Response.badRequest(res, '只有购买过该商品的用户才能评价');
    }

    // 检查是否已经评价过
    const existingReview = await database.get(
      'SELECT * FROM reviews WHERE user_id = ? AND product_id = ?',
      [userId, product_id]
    );

    if (existingReview) {
      return Response.badRequest(res, '您已经评价过该商品');
    }

    // 创建评价
    const result = await database.run(
      `INSERT INTO reviews (user_id, product_id, rating, content)
       VALUES (?, ?, ?, ?)`,
      [userId, product_id, rating, content.trim()]
    );

    // 获取新创建的评价
    const review = await database.get(
      `SELECT r.*, u.username FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.id = ?`,
      [result.lastID]
    );

    // 更新商品评分统计
    await updateProductRating(product_id);

    Response.success(res, review, '评价成功', 201);
  } catch (error) {
    console.error('Create review error:', error);
    next(error);
  }
};

/**
 * 更新商品评价
 */
exports.updateReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { rating, content } = req.body;

    // 检查评价是否存在且属于当前用户
    const review = await database.get(
      'SELECT * FROM reviews WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (!review) {
      return Response.notFound(res, '评价不存在');
    }

    // 验证评分
    if (rating !== undefined) {
      if (rating < 1 || rating > 5) {
        return Response.badRequest(res, '评分必须在1-5之间');
      }
    }

    // 构建更新字段
    const updates = [];
    const params = [];

    if (rating !== undefined) {
      updates.push('rating = ?');
      params.push(rating);
    }

    if (content !== undefined) {
      if (content.trim().length === 0) {
        return Response.badRequest(res, '评价内容不能为空');
      }
      updates.push('content = ?');
      params.push(content.trim());
    }

    if (updates.length === 0) {
      return Response.badRequest(res, '没有要更新的字段');
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    await database.run(
      `UPDATE reviews SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    // 更新商品评分统计
    await updateProductRating(review.product_id);

    // 获取更新后的评价
    const updatedReview = await database.get(
      `SELECT r.*, u.username FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.id = ?`,
      [id]
    );

    Response.success(res, updatedReview, '评价更新成功');
  } catch (error) {
    console.error('Update review error:', error);
    next(error);
  }
};

/**
 * 删除评价
 */
exports.deleteReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // 检查评价是否存在且属于当前用户
    const review = await database.get(
      'SELECT * FROM reviews WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (!review) {
      return Response.notFound(res, '评价不存在');
    }

    const productId = review.product_id;

    await database.run('DELETE FROM reviews WHERE id = ?', [id]);

    // 更新商品评分统计
    await updateProductRating(productId);

    Response.success(res, null, '评价删除成功');
  } catch (error) {
    console.error('Delete review error:', error);
    next(error);
  }
};

/**
 * 获取用户评价历史
 */
exports.getUserReviews = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    // 获取总数
    const countResult = await database.get(
      'SELECT COUNT(*) as total FROM reviews WHERE user_id = ?',
      [userId]
    );
    const total = countResult.total;

    // 获取评价列表
    const reviews = await database.all(
      `SELECT
        r.*,
        p.name as product_name,
        p.image_url as product_image,
        p.points as product_points
       FROM reviews r
       LEFT JOIN products p ON r.product_id = p.id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, parseInt(limit), offset]
    );

    Response.success(res, {
      reviews,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total
      }
    });
  } catch (error) {
    console.error('Get user reviews error:', error);
    next(error);
  }
};

/**
 * 更新商品评分统计
 */
async function updateProductRating(productId) {
  // 计算平均评分和评价数量
  const stats = await database.get(
    `SELECT
      COUNT(*) as review_count,
      AVG(rating) as avg_rating
     FROM reviews
     WHERE product_id = ?`,
    [productId]
  );

  const reviewCount = stats.review_count || 0;
  const avgRating = stats.avg_rating ? parseFloat(stats.avg_rating.toFixed(1)) : 0;

  // 更新商品表
  await database.run(
    `UPDATE products SET
      review_count = ?,
      rating = ?,
      updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [reviewCount, avgRating, productId]
  );
}
