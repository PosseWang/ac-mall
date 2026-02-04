const app = require('./app');
const database = require('./config/database');
require('dotenv').config();

const PORT = process.env.PORT || 3000;

// 启动服务器
async function startServer() {
  try {
    // 连接数据库
    await database.connect();
    console.log('✓ 数据库连接成功');

    // 启动HTTP服务器
    app.listen(PORT, () => {
      console.log(`✓ 服务器启动成功`);
      console.log(`✓ 服务地址: http://localhost:${PORT}`);
      console.log(`✓ 健康检查: http://localhost:${PORT}/api/health`);
      console.log(`✓ 数据库测试: http://localhost:${PORT}/api/test/database`);
    });
  } catch (error) {
    console.error('✗ 服务器启动失败:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGINT', async () => {
  console.log('\n正在关闭服务器...');
  await database.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n正在关闭服务器...');
  await database.close();
  process.exit(0);
});

startServer();
