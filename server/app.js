const express = require('express');
const cors = require('cors');
const path = require('path');
const { testConnection } = require('./config/db');
require('dotenv').config();

// 导入路由
const authRoutes = require('./routes/auth');
const goodsRoutes = require('./routes/goods');
const categoryRoutes = require('./routes/categories');
const uploadRoutes = require('./routes/upload');
const syncRoutes = require('./routes/sync');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务（图片访问）
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/goods', goodsRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/sync', syncRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({
    code: 0,
    msg: '服务器运行正常',
    data: {
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    }
  });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({
    code: 404,
    msg: '接口不存在',
    data: null
  });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({
    code: 500,
    msg: '服务器内部错误',
    data: null
  });
});

// 启动服务器
async function startServer() {
  // 测试数据库连接
  const dbConnected = await testConnection();

  if (!dbConnected) {
    console.error('❌ 无法连接到数据库，请检查配置');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`✅ 服务器已启动，监听端口 ${PORT}`);
    console.log(`📡 API地址: http://localhost:${PORT}/api`);
    console.log(`🔗 健康检查: http://localhost:${PORT}/api/health`);
  });
}

startServer();
