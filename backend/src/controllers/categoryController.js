const database = require('../config/database');
const Response = require('../utils/response');

/**
 * 获取所有分类
 */
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await database.all(`
      SELECT 
        c.*,
        COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id AND p.status = 'active'
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `);

    Response.success(res, categories);
  } catch (error) {
    next(error);
  }
};

/**
 * 获取分类详情
 */
exports.getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await database.get(`
      SELECT 
        c.*,
        COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id AND p.status = 'active'
      WHERE c.id = ?
      GROUP BY c.id
    `, [id]);

    if (!category) {
      return Response.notFound(res, '分类不存在');
    }

    Response.success(res, category);
  } catch (error) {
    next(error);
  }
};

/**
 * 创建分类（管理员）
 */
exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, sort_order } = req.body;

    if (!name) {
      return Response.error(res, '分类名称为必填项', 400);
    }

    // 检查分类名是否已存在
    const existCategory = await database.get(
      'SELECT id FROM categories WHERE name = ?',
      [name]
    );

    if (existCategory) {
      return Response.error(res, '分类名称已存在', 400);
    }

    // 插入分类
    const result = await database.run(`
      INSERT INTO categories (name, description, sort_order)
      VALUES (?, ?, ?)
    `, [name, description || '', sort_order || 0]);

    // 获取新创建的分类
    const category = await database.get(
      'SELECT * FROM categories WHERE id = ?',
      [result.lastID]
    );

    Response.success(res, category, '分类创建成功', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * 更新分类（管理员）
 */
exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, sort_order } = req.body;

    // 检查分类是否存在
    const category = await database.get('SELECT id FROM categories WHERE id = ?', [id]);
    if (!category) {
      return Response.notFound(res, '分类不存在');
    }

    // 如果更新名称，检查是否重复
    if (name) {
      const existCategory = await database.get(
        'SELECT id FROM categories WHERE name = ? AND id != ?',
        [name, id]
      );
      if (existCategory) {
        return Response.error(res, '分类名称已存在', 400);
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
    if (sort_order !== undefined) {
      updates.push('sort_order = ?');
      params.push(sort_order);
    }

    if (updates.length === 0) {
      return Response.error(res, '没有要更新的字段', 400);
    }

    params.push(id);

    await database.run(`
      UPDATE categories
      SET ${updates.join(', ')}
      WHERE id = ?
    `, params);

    // 获取更新后的分类
    const updatedCategory = await database.get(
      'SELECT * FROM categories WHERE id = ?',
      [id]
    );

    Response.success(res, updatedCategory, '分类更新成功');
  } catch (error) {
    next(error);
  }
};

/**
 * 删除分类（管理员）
 */
exports.deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    // 检查分类是否存在
    const category = await database.get('SELECT id FROM categories WHERE id = ?', [id]);
    if (!category) {
      return Response.notFound(res, '分类不存在');
    }

    // 检查是否有关联的商品
    const product = await database.get(
      'SELECT id FROM products WHERE category_id = ?',
      [id]
    );

    if (product) {
      return Response.error(res, '该分类下有商品，无法删除', 400);
    }

    // 删除分类
    await database.run('DELETE FROM categories WHERE id = ?', [id]);

    Response.success(res, null, '分类删除成功');
  } catch (error) {
    next(error);
  }
};
