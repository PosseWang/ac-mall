const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, '../../database/mall.db');

if (!fs.existsSync(dbPath)) {
  console.log('数据库不存在，请先运行 npm run init-db');
  process.exit(1);
}

const db = new sqlite3.Database(dbPath);

console.log('开始数据库迁移...');

db.serialize(() => {
  // 添加商品评价表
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

  // 添加商品表的评分字段
  db.run(`ALTER TABLE products ADD COLUMN rating REAL DEFAULT 0`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('添加rating字段失败:', err);
    } else {
      console.log('✓ 商品表rating字段已存在');
    }
  });

  db.run(`ALTER TABLE products ADD COLUMN review_count INTEGER DEFAULT 0`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('添加review_count字段失败:', err);
    } else {
      console.log('✓ 商品表review_count字段已存在');
    }
  });

  // 创建索引
  db.run('CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id)', (err) => {
    if (err) console.error('创建索引失败:', err);
    else console.log('✓ reviews索引创建成功');
  });

  db.run('CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id)', (err) => {
    if (err) console.error('创建索引失败:', err);
    else console.log('✓ reviews用户索引创建成功');
  });

  setTimeout(() => {
    db.close((err) => {
      if (err) {
        console.error('关闭数据库失败:', err);
      } else {
        console.log('\n✓ 数据库迁移完成！');
      }
    });
  }, 500);
});
