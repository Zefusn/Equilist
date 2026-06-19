const express = require('express');
const router = express.Router();
const syncController = require('../controllers/syncController');
const authMiddleware = require('../middleware/auth');

// 所有路由都需要认证
router.use(authMiddleware);

// 备份数据到云端
router.post('/backup', syncController.backupData);

// 从云端恢复数据
router.get('/restore', syncController.restoreData);

module.exports = router;
