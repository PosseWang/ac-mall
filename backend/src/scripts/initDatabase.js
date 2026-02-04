const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const dbDir = path.resolve(__dirname, '../../database');
const dbPath = path.join(dbDir, 'mall.db');

// 确保database目录存在
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// 删除旧数据库（开发阶段）
if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
  console.log('已删除旧数据库');
}

const db = new sqlite3.Database(dbPath);

console.log('开始初始化数据库...');

db.serialize(async () => {
  // 启用外键约束
  db.run('PRAGMA foreign_keys = ON');

  // 1. 创建用户表
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      points INTEGER DEFAULT 0,
      avatar TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('创建用户表失败:', err);
    else console.log('✓ 用户表创建成功');
  });

  // 2. 创建商品分类表
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('创建分类表失败:', err);
    else console.log('✓ 商品分类表创建成功');
  });

  // 3. 创建商品表
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      category_id INTEGER,
      points INTEGER NOT NULL,
      stock INTEGER DEFAULT 0,
      image_url TEXT,
      status TEXT DEFAULT 'active',
      sales INTEGER DEFAULT 0,
      rating REAL DEFAULT 0,
      review_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `, (err) => {
    if (err) console.error('创建商品表失败:', err);
    else console.log('✓ 商品表创建成功');
  });

  // 4. 创建购物车表
  db.run(`
    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id),
      UNIQUE(user_id, product_id)
    )
  `, (err) => {
    if (err) console.error('创建购物车表失败:', err);
    else console.log('✓ 购物车表创建成功');
  });

  // 5. 创建订单表
  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      total_points INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      address_id INTEGER,
      remark TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (address_id) REFERENCES addresses(id)
    )
  `, (err) => {
    if (err) console.error('创建订单表失败:', err);
    else console.log('✓ 订单表创建成功');
  });

  // 6. 创建订单明细表
  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      points INTEGER NOT NULL,
      subtotal_points INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `, (err) => {
    if (err) console.error('创建订单明细表失败:', err);
    else console.log('✓ 订单明细表创建成功');
  });

  // 7. 创建收货地址表
  db.run(`
    CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      receiver_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      province TEXT NOT NULL,
      city TEXT NOT NULL,
      district TEXT NOT NULL,
      detail TEXT NOT NULL,
      is_default INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `, (err) => {
    if (err) console.error('创建地址表失败:', err);
    else console.log('✓ 收货地址表创建成功');
  });

  // 8. 创建积分历史表
  db.run(`
    CREATE TABLE IF NOT EXISTS point_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      points INTEGER NOT NULL,
      balance INTEGER NOT NULL,
      source TEXT,
      order_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (order_id) REFERENCES orders(id)
    )
  `, (err) => {
    if (err) console.error('创建积分历史表失败:', err);
    else console.log('✓ 积分历史表创建成功');
  });

  // 9. 创建商品收藏表
  db.run(`
    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id),
      UNIQUE(user_id, product_id)
    )
  `, (err) => {
    if (err) console.error('创建收藏表失败:', err);
    else console.log('✓ 商品收藏表创建成功');
  });

  // 10. 创建商品评价表
  db.run(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id),
      UNIQUE(user_id, product_id)
    )
  `, (err) => {
    if (err) console.error('创建评价表失败:', err);
    else console.log('✓ 商品评价表创建成功');
  });

  // 创建索引
  setTimeout(() => {
    db.run('CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)');
    db.run('CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)');
    db.run('CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_products_status ON products(status)');
    db.run('CREATE INDEX IF NOT EXISTS idx_cart_user ON cart_items(user_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)');
    db.run('CREATE INDEX IF NOT EXISTS idx_points_user ON point_history(user_id)');
    console.log('✓ 索引创建成功');

    // 插入初始数据
    insertInitialData();
  }, 500);
});

async function insertInitialData() {
  console.log('\n开始插入初始数据...');

  // 密码加密
  const password1 = await bcrypt.hash('password1', 10);
  const password2 = await bcrypt.hash('password2', 10);
  const password3 = await bcrypt.hash('password3', 10);
  const adminPassword = await bcrypt.hash('admin123', 10);

  // 插入测试用户
  db.run(`
    INSERT INTO users (username, password, email, phone, role, points) VALUES
    ('user1', ?, 'user1@example.com', '13800138001', 'user', 100),
    ('user2', ?, 'user2@example.com', '13800138002', 'user', 200),
    ('user3', ?, 'user3@example.com', '13800138003', 'user', 150),
    ('admin', ?, 'admin@example.com', '13800138000', 'admin', 0)
  `, [password1, password2, password3, adminPassword], (err) => {
    if (err) console.error('插入用户数据失败:', err);
    else console.log('✓ 测试用户数据插入成功');
  });

  // 插入商品分类
  db.run(`
    INSERT INTO categories (name, description, sort_order) VALUES
    ('电子产品', '电子数码类商品', 1),
    ('生活用品', '日常生活用品', 2),
    ('办公用品', '办公文具用品', 3)
  `, (err) => {
    if (err) console.error('插入分类数据失败:', err);
    else console.log('✓ 商品分类数据插入成功');
  });

  // 等待插入完成后关闭数据库
  setTimeout(() => {
    db.close((err) => {
      if (err) {
        console.error('关闭数据库失败:', err);
      } else {
        console.log('\n✓ 数据库初始化完成！');
        console.log('数据库位置:', dbPath);
      }
    });
  }, 1000);
}
