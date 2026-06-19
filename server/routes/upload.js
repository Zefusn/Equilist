const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/uploadController');
const authMiddleware = require('../middleware/auth');

// 上传图片（需要认证）
router.post('/image', authMiddleware, uploadController.upload.single('file'), uploadController.uploadImage);

module.exports = router;
