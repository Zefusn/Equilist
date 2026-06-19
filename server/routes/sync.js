const express = require('express');
const router = express.Router();
const syncController = require('../controllers/syncController');
const authMiddleware = require('../middleware/auth');

// 所有路由都需要认证
router.use(authMiddleware);

// 备份数据
router.post('/backup', syncController.backupData);

// 恢复数据
router.get('/restore', syncController.restoreData);

// 获取备份信息
router.get('/info', syncController.getBackupInfo);

module.exports = router;
