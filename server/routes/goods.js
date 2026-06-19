const express = require('express');
const router = express.Router();
const goodsController = require('../controllers/goodsController');
const authMiddleware = require('../middleware/auth');

// 所有路由都需要认证
router.use(authMiddleware);

// 获取物品列表
router.get('/list', goodsController.getGoodsList);

// 获取统计数据
router.get('/stats', goodsController.getStats);

// 更新排序（必须在 /:id 之前）
router.put('/sort', goodsController.updateSort);

// 获取物品详情
router.get('/:id', goodsController.getGoodsDetail);

// 创建物品
router.post('/', goodsController.createGoods);

// 更新物品
router.put('/:id', goodsController.updateGoods);

// 删除物品
router.delete('/:id', goodsController.deleteGoods);

module.exports = router;
