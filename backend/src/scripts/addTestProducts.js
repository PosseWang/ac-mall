const database = require('../config/database');

// 测试商品数据
const testProducts = [
  {
    name: '无线蓝牙耳机',
    description: '高品质蓝牙5.0，降噪效果好，续航20小时',
    category_id: 1,
    points: 200,
    stock: 50
  },
  {
    name: '无线鼠标',
    description: '人体工学设计，2.4G无线连接，静音按键',
    category_id: 1,
    points: 80,
    stock: 100
  },
  {
    name: '机械键盘',
    description: 'RGB背光，青轴手感，游戏办公两用',
    category_id: 1,
    points: 300,
    stock: 30
  },
  {
    name: '保温杯',
    description: '304不锈钢，24小时保温，500ml容量',
    category_id: 2,
    points: 50,
    stock: 200
  },
  {
    name: '雨伞',
    description: '三折自动伞，晴雨两用，防紫外线',
    category_id: 2,
    points: 30,
    stock: 150
  },
  {
    name: '笔记本套装',
    description: 'A5活页本+中性笔套装，办公学习必备',
    category_id: 3,
    points: 25,
    stock: 300
  },
  {
    name: '移动硬盘',
    description: '1TB大容量，USB3.0高速传输',
    category_id: 1,
    points: 350,
    stock: 40
  },
  {
    name: '运动水壶',
    description: '大容量运动水壶，便携提手设计',
    category_id: 2,
    points: 35,
    stock: 180
  }
];

async function addTestProducts() {
  try {
    await database.connect();
    console.log('开始添加测试商品...\n');

    for (const product of testProducts) {
      const result = await database.run(`
        INSERT INTO products (name, description, category_id, points, stock, status)
        VALUES (?, ?, ?, ?, ?, 'active')
      `, [
        product.name,
        product.description,
        product.category_id,
        product.points,
        product.stock
      ]);

      console.log(`✓ 添加商品: ${product.name} (ID: ${result.lastID})`);
    }

    console.log('\n✓ 所有测试商品添加完成！');
    
    // 查询并显示商品列表
    const products = await database.all(`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.id
    `);

    console.log('\n当前商品列表:');
    console.table(products.map(p => ({
      ID: p.id,
      名称: p.name,
      分类: p.category_name,
      积分: p.points,
      库存: p.stock,
      状态: p.status
    })));

    await database.close();
  } catch (error) {
    console.error('添加测试商品失败:', error);
    process.exit(1);
  }
}

addTestProducts();
