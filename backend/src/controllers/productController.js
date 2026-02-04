const database = require('../config/database');
const Response = require('../utils/response');

/**
 * 获取商品列表（带分页、搜索、排序）
 */
exports.getProducts = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      search,
      sort = 'created_at',
      order = 'desc',
      status
    } = req.query;

    const offset = (page - 1) * limit;
    
    // 构建查询条件
    let whereConditions = [];
    let params = [];

    if (category) {
      whereConditions.push('p.category_id = ?');
      params.push(category);
    }

    if (search) {
      whereConditions.push('(p.name LIKE ? OR p.description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    if (status) {
      whereConditions.push('p.status = ?');
      params.push(status);
    }

    const whereClause = whereConditions.length > 0 
      ? 'WHERE ' + whereConditions.join(' AND ')
      : '';

    // 验证排序字段
    const allowedSortFields = ['points', 'sales', 'created_at', 'stock', 'name'];
    const sortField = allowedSortFields.includes(sort) ? sort : 'created_at';
    const sortOrder = order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    // 查询商品列表
    const products = await database.all(`
      SELECT 
        p.*,
        c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereClause}
      ORDER BY p.${sortField} ${sortOrder}
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    // 查询总数
    const countResult = await database.get(`
      SELECT COUNT(*) as total
      FROM products p
      ${whereClause}
    `, params);

    Response.success(res, {
      products,
      total: countResult.total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(countResult.total / limit)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 获取商品详情
 */
exports.getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await database.get(`
      SELECT 
        p.*,
        c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `, [id]);

    if (!product) {
      return Response.notFound(res, '商品不存在');
    }

    Response.success(res, product);
  } catch (error) {
    next(error);
  }
};

/**
 * 创建商品（管理员）
 */
exports.createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      category_id,
      points,
      stock,
      image_url
    } = req.body;

    // 验证必填字段
    if (!name || !category_id || !points) {
      return Response.error(res, '商品名称、分类和积分为必填项', 400);
    }

    // 验证分类是否存在
    const category = await database.get(
      'SELECT id FROM categories WHERE id = ?',
      [category_id]
    );

    if (!category) {
      return Response.error(res, '商品分类不存在', 400);
    }

    // 插入商品
    const result = await database.run(`
      INSERT INTO products (name, description, category_id, points, stock, image_url, status)
      VALUES (?, ?, ?, ?, ?, ?, 'active')
    `, [name, description || '', category_id, points, stock || 0, image_url || '']);

    // 获取新创建的商品
    const product = await database.get(
      'SELECT * FROM products WHERE id = ?',
      [result.lastID]
    );

    Response.success(res, product, '商品创建成功', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * 更新商品（管理员）
 */
exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      category_id,
      points,
      stock,
      image_url,
      status
    } = req.body;

    // 检查商品是否存在
    const product = await database.get('SELECT id FROM products WHERE id = ?', [id]);
    if (!product) {
      return Response.notFound(res, '商品不存在');
    }

    // 如果更新分类，验证分类是否存在
    if (category_id) {
      const category = await database.get(
        'SELECT id FROM categories WHERE id = ?',
        [category_id]
      );
      if (!category) {
        return Response.error(res, '商品分类不存在', 400);
      }
    }

    // 构建更新字段
    const updates = [];
    const params = [];

    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description);
    }
    if (category_id !== undefined) {
      updates.push('category_id = ?');
      params.push(category_id);
    }
    if (points !== undefined) {
      updates.push('points = ?');
      params.push(points);
    }
    if (stock !== undefined) {
      updates.push('stock = ?');
      params.push(stock);
    }
    if (image_url !== undefined) {
      updates.push('image_url = ?');
      params.push(image_url);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      params.push(status);
    }

    if (updates.length === 0) {
      return Response.error(res, '没有要更新的字段', 400);
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    await database.run(`
      UPDATE products
      SET ${updates.join(', ')}
      WHERE id = ?
    `, params);

    // 获取更新后的商品
    const updatedProduct = await database.get(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );

    Response.success(res, updatedProduct, '商品更新成功');
  } catch (error) {
    next(error);
  }
};

/**
 * 删除商品（管理员）
 */
exports.deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    // 检查商品是否存在
    const product = await database.get('SELECT id FROM products WHERE id = ?', [id]);
    if (!product) {
      return Response.notFound(res, '商品不存在');
    }

    // 检查是否有关联的订单
    const orderItem = await database.get(
      'SELECT id FROM order_items WHERE product_id = ?',
      [id]
    );

    if (orderItem) {
      return Response.error(res, '该商品有关联订单，无法删除', 400);
    }

    // 删除商品
    await database.run('DELETE FROM products WHERE id = ?', [id]);

    Response.success(res, null, '商品删除成功');
  } catch (error) {
    next(error);
  }
};

/**
 * 更新商品状态（上架/下架）
 */
exports.updateProductStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['active', 'inactive'].includes(status)) {
      return Response.error(res, '状态值无效，只能为active或inactive', 400);
    }

    // 检查商品是否存在
    const product = await database.get('SELECT id FROM products WHERE id = ?', [id]);
    if (!product) {
      return Response.notFound(res, '商品不存在');
    }

    // 更新状态
    await database.run(
      'UPDATE products SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, id]
    );

    Response.success(res, { status }, status === 'active' ? '商品已上架' : '商品已下架');
  } catch (error) {
    next(error);
  }
};

/**
 * 批量更新商品库存
 */
exports.updateProductStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { stock } = req.body;

    if (stock === undefined || stock < 0) {
      return Response.error(res, '库存数量无效', 400);
    }

    // 检查商品是否存在
    const product = await database.get('SELECT id FROM products WHERE id = ?', [id]);
    if (!product) {
      return Response.notFound(res, '商品不存在');
    }

    // 更新库存
    await database.run(
      'UPDATE products SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [stock, id]
    );

    Response.success(res, { stock }, '库存更新成功');
  } catch (error) {
    next(error);
  }
};
