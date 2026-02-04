const database = require('../config/database');
const Response = require('../utils/response');

/**
 * 获取购物车
 */
exports.getCart = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // 查询购物车商品（连接商品表获取详细信息）
    const items = await database.all(`
      SELECT 
        ci.id,
        ci.product_id,
        ci.quantity,
        ci.created_at,
        p.name as product_name,
        p.points,
        p.stock,
        p.image_url,
        p.status,
        (ci.quantity * p.points) as subtotal
      FROM cart_items ci
      LEFT JOIN products p ON ci.product_id = p.id
      WHERE ci.user_id = ?
      ORDER BY ci.created_at DESC
    `, [userId]);
    
    // 计算总积分
    const totalPoints = items.reduce((sum, item) => sum + (item.subtotal || 0), 0);
    
    // 检查商品状态和库存
    const validItems = items.map(item => ({
      ...item,
      is_available: item.status === 'active' && item.stock > 0,
      is_stock_enough: item.stock >= item.quantity
    }));
    
    Response.success(res, {
      items: validItems,
      total_points: totalPoints,
      item_count: validItems.length
    });
  } catch (error) {
    console.error('Get cart error:', error);
    Response.serverError(res, '获取购物车失败');
  }
};

/**
 * 添加商品到购物车
 */
exports.addToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { product_id, quantity = 1 } = req.body;

    // 验证参数
    if (!product_id || quantity < 1) {
      return Response.badRequest(res, '商品ID和数量必须有效');
    }

    // 检查商品是否存在且有效
    const product = await database.get(
      'SELECT * FROM products WHERE id = ?',
      [product_id]
    );

    if (!product) {
      return Response.notFound(res, '商品不存在');
    }
    
    if (product.status !== 'active') {
      return Response.badRequest(res, '商品已下架');
    }
    
    if (product.stock < quantity) {
      return Response.badRequest(res, '库存不足');
    }
    
    // 检查是否已在购物车中
    const existingItem = await database.get(
      'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?',
      [userId, product_id]
    );
    
    if (existingItem) {
      // 更新数量
      const newQuantity = existingItem.quantity + quantity;
      
      if (product.stock < newQuantity) {
        return Response.badRequest(res, '库存不足');
      }
      
      await database.run(
        'UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newQuantity, existingItem.id]
      );
      
      Response.success(res, {
        id: existingItem.id,
        product_id,
        quantity: newQuantity
      }, '已增加商品数量');
    } else {
      // 添加新项
      const result = await database.run(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [userId, product_id, quantity]
      );
      
      Response.success(res, {
        id: result.lastID,
        product_id,
        quantity
      }, '添加成功');
    }
  } catch (error) {
    console.error('Add to cart error:', error);
    Response.serverError(res, '添加失败');
  }
};

/**
 * 更新购物车商品数量
 */
exports.updateCartItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { quantity } = req.body;
    
    // 验证参数
    if (!quantity || quantity < 1) {
      return Response.badRequest(res, '数量必须大于0');
    }
    
    // 检查购物车项是否存在且属于当前用户
    const cartItem = await database.get(
      'SELECT ci.*, p.stock FROM cart_items ci LEFT JOIN products p ON ci.product_id = p.id WHERE ci.id = ? AND ci.user_id = ?',
      [id, userId]
    );
    
    if (!cartItem) {
      return Response.notFound(res, '购物车项不存在');
    }
    
    // 检查库存
    if (cartItem.stock < quantity) {
      return Response.badRequest(res, '库存不足');
    }
    
    // 更新数量
    await database.run(
      'UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [quantity, id]
    );
    
    Response.success(res, { id, quantity }, '更新成功');
  } catch (error) {
    console.error('Update cart error:', error);
    Response.serverError(res, '更新失败');
  }
};

/**
 * 删除购物车商品
 */
exports.removeFromCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    // 检查购物车项是否存在且属于当前用户
    const cartItem = await database.get(
      'SELECT * FROM cart_items WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    
    if (!cartItem) {
      return Response.notFound(res, '购物车项不存在');
    }
    
    // 删除
    await database.run('DELETE FROM cart_items WHERE id = ?', [id]);
    
    Response.success(res, null, '删除成功');
  } catch (error) {
    console.error('Remove from cart error:', error);
    Response.serverError(res, '删除失败');
  }
};

/**
 * 清空购物车
 */
exports.clearCart = async (req, res) => {
  try {
    const userId = req.user.id;
    
    await database.run('DELETE FROM cart_items WHERE user_id = ?', [userId]);
    
    Response.success(res, null, '购物车已清空');
  } catch (error) {
    console.error('Clear cart error:', error);
    Response.serverError(res, '清空失败');
  }
};

/**
 * 批量删除购物车商品
 */
exports.batchRemove = async (req, res) => {
  try {
    const userId = req.user.id;
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return Response.badRequest(res, '请选择要删除的商品');
    }
    
    // 生成占位符
    const placeholders = ids.map(() => '?').join(',');
    
    // 删除
    await database.run(
      `DELETE FROM cart_items WHERE id IN (${placeholders}) AND user_id = ?`,
      [...ids, userId]
    );
    
    Response.success(res, null, '批量删除成功');
  } catch (error) {
    console.error('Batch remove error:', error);
    Response.serverError(res, '批量删除失败');
  }
};
