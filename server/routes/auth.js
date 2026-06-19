const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');

// 微信登录（无需认证）
router.post('/wx-login', authController.wxLogin);

// 获取用户信息（需要认证）
router.get('/profile', authMiddleware, authController.getProfile);

// 更新用户信息（需要认证）
router.put('/profile', authMiddleware, authController.updateProfile);

module.exports = router;
