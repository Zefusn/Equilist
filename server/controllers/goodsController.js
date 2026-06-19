const { pool } = require('../config/db');

// 获取物品列表
async function getGoodsList(req, res) {
  try {
    const userId = req.user.userId;
    const { page = 1, pageSize = 20, keyword, categoryId, status } = req.query;

    let whereClause = 'WHERE user_id = ?';
    let params = [userId];

    if (keyword) {
      whereClause += ' AND (name LIKE ? OR remark LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    if (categoryId) {
      whereClause += ' AND category_id = ?';
      params.push(categoryId);
    }

    if (status) {
      whereClause += ' AND status = ?';
      params.push(parseInt(status));
    }

    // 查询总数
    const [countResult] = await pool.execute(
      `SELECT COUNT(*) as total FROM goods ${whereClause}`,
      params
    );
    const total = countResult[0].total;

    // 查询列表
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    const [goodsList] = await pool.execute(
      `SELECT * FROM goods ${whereClause} ORDER BY sort_order ASC, create_time DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(pageSize), offset]
    );

    // 查询每个商品的图片
    for (let item of goodsList) {
      const [images] = await pool.execute(
        'SELECT image_url FROM goods_images WHERE goods_id = ?',
        [item.id]
      );
      item.images = images.map(img => img.image_url);
    }

    res.json({
      code: 0,
      msg: 'success',
      data: {
        list: goodsList,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    console.error('获取物品列表错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 获取物品详情
async function getGoodsDetail(req, res) {
  try {
    const userId = req.user.userId;
    const goodsId = req.params.id;

    const [goods] = await pool.execute(
      'SELECT * FROM goods WHERE id = ? AND user_id = ?',
      [goodsId, userId]
    );

    if (goods.length === 0) {
      return res.status(404).json({
        code: 404,
        msg: '物品不存在',
        data: null
      });
    }

    // 查询图片
    const [images] = await pool.execute(
      'SELECT image_url FROM goods_images WHERE goods_id = ?',
      [goodsId]
    );
    goods[0].images = images.map(img => img.image_url);

    res.json({
      code: 0,
      msg: 'success',
      data: goods[0]
    });
  } catch (error) {
    console.error('获取物品详情错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 创建物品
async function createGoods(req, res) {
  try {
    const userId = req.user.userId;
    const { name, categoryId, categoryName, price, buyTime, status, warrantyEnd, images, remark } = req.body;

    // 验证必填字段
    if (!name || !status) {
      return res.status(400).json({
        code: 400,
        msg: '名称和状态为必填项',
        data: null
      });
    }

    // 插入物品记录
    const [result] = await pool.execute(
      `INSERT INTO goods (user_id, name, category_id, category_name, price, buy_time, status, warranty_end, remark, create_time, update_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [userId, name, categoryId, categoryName, price, buyTime, status, warrantyEnd, remark]
    );

    const goodsId = result.insertId;

    // 插入图片记录
    if (images && images.length > 0) {
      for (let imageUrl of images) {
        await pool.execute(
          'INSERT INTO goods_images (goods_id, image_url) VALUES (?, ?)',
          [goodsId, imageUrl]
        );
      }
    }

    res.json({
      code: 0,
      msg: '创建成功',
      data: { id: goodsId }
    });
  } catch (error) {
    console.error('创建物品错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 更新物品
async function updateGoods(req, res) {
  try {
    const userId = req.user.userId;
    const goodsId = req.params.id;
    const { name, categoryId, categoryName, price, buyTime, status, warrantyEnd, images, remark } = req.body;

    // 验证物品归属
    const [existing] = await pool.execute(
      'SELECT id FROM goods WHERE id = ? AND user_id = ?',
      [goodsId, userId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        code: 404,
        msg: '物品不存在',
        data: null
      });
    }

    // 更新物品记录
    await pool.execute(
      `UPDATE goods SET name = ?, category_id = ?, category_name = ?, price = ?, buy_time = ?,
       status = ?, warranty_end = ?, remark = ?, update_time = NOW() WHERE id = ?`,
      [name, categoryId, categoryName, price, buyTime, status, warrantyEnd, remark, goodsId]
    );

    // 更新图片（先删后插）
    await pool.execute('DELETE FROM goods_images WHERE goods_id = ?', [goodsId]);
    if (images && images.length > 0) {
      for (let imageUrl of images) {
        await pool.execute(
          'INSERT INTO goods_images (goods_id, image_url) VALUES (?, ?)',
          [goodsId, imageUrl]
        );
      }
    }

    res.json({
      code: 0,
      msg: '更新成功',
      data: null
    });
  } catch (error) {
    console.error('更新物品错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 删除物品
async function deleteGoods(req, res) {
  try {
    const userId = req.user.userId;
    const goodsId = req.params.id;

    // 验证物品归属
    const [existing] = await pool.execute(
      'SELECT id FROM goods WHERE id = ? AND user_id = ?',
      [goodsId, userId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        code: 404,
        msg: '物品不存在',
        data: null
      });
    }

    // 删除图片记录
    await pool.execute('DELETE FROM goods_images WHERE goods_id = ?', [goodsId]);
    // 删除物品记录
    await pool.execute('DELETE FROM goods WHERE id = ?', [goodsId]);

    res.json({
      code: 0,
      msg: '删除成功',
      data: null
    });
  } catch (error) {
    console.error('删除物品错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 获取统计数据
async function getStats(req, res) {
  try {
    const userId = req.user.userId;

    // 总数和总值
    const [totalResult] = await pool.execute(
      'SELECT COUNT(*) as total, COALESCE(SUM(price), 0) as totalValue FROM goods WHERE user_id = ?',
      [userId]
    );

    // 各状态数量
    const [statusResult] = await pool.execute(
      'SELECT status, COUNT(*) as count FROM goods WHERE user_id = ? GROUP BY status',
      [userId]
    );

    const statusMap = {};
    statusResult.forEach(item => {
      statusMap[item.status] = item.count;
    });

    res.json({
      code: 0,
      msg: 'success',
      data: {
        total: totalResult[0].total,
        totalValue: totalResult[0].totalValue,
        inUse: statusMap[1] || 0,
        idle: statusMap[2] || 0,
        repair: statusMap[3] || 0,
        sold: statusMap[4] || 0,
        scrapped: statusMap[5] || 0
      }
    });
  } catch (error) {
    console.error('获取统计数据错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 更新排序
async function updateSort(req, res) {
  try {
    const userId = req.user.userId;
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({
        code: 400,
        msg: '参数错误',
        data: null
      });
    }

    // 批量更新排序
    for (let i = 0; i < ids.length; i++) {
      await pool.execute(
        'UPDATE goods SET sort_order = ? WHERE id = ? AND user_id = ?',
        [i, ids[i], userId]
      );
    }

    res.json({
      code: 0,
      msg: '排序更新成功',
      data: null
    });
  } catch (error) {
    console.error('更新排序错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

module.exports = {
  getGoodsList,
  getGoodsDetail,
  createGoods,
  updateGoods,
  deleteGoods,
  getStats,
  updateSort
};
