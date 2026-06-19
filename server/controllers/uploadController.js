const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// 配置multer存储
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    // 确保目录存在
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // 生成唯一文件名
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'goods-' + uniqueSuffix + ext);
  }
});

// 文件过滤器
const fileFilter = (req, file, cb) => {
  // 只允许图片格式
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('只支持 jpg、png、gif、webp 格式的图片'), false);
  }
};

// 创建multer实例
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 // 5MB
  }
});

// 上传单张图片
async function uploadImage(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        code: 400,
        msg: '请选择要上传的图片',
        data: null
      });
    }

    // 返回可访问的URL
    const imageUrl = `/uploads/${req.file.filename}`;

    res.json({
      code: 0,
      msg: '上传成功',
      data: { url: imageUrl }
    });
  } catch (error) {
    console.error('上传图片错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

module.exports = {
  upload,
  uploadImage
};
