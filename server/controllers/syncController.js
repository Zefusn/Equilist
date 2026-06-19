const { pool } = require('../config/db');

// 确保参数不含 undefined
function safe(val, fallback) {
  if (val === undefined || val === null) return fallback !== undefined ? fallback : null;
  return val;
}

// 备份数据到云端
async function backupData(req, res) {
  try {
    const userId = req.user.userId;
    const { goods, categories } = req.body;

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // 删除旧数据
      await connection.execute('DELETE FROM goods_images WHERE goods_id IN (SELECT id FROM goods WHERE user_id = ?)', [userId]);
      await connection.execute('DELETE FROM goods WHERE user_id = ?', [userId]);
      await connection.execute('DELETE FROM categories WHERE user_id = ?', [userId]);

      // 插入分类，建立 id 映射
      const categoryIdMap = {};
      if (categories && categories.length > 0) {
        for (let cat of categories) {
          const [result] = await connection.execute(
            'INSERT INTO categories (user_id, name, create_time) VALUES (?, ?, ?)',
            [userId, safe(cat.name, '未分类'), safe(cat.createTime, new Date().toISOString())]
          );
          categoryIdMap[cat.id] = result.insertId;
        }
      }

      // 插入物品
      if (goods && goods.length > 0) {
        for (let item of goods) {
          const categoryId = categoryIdMap[item.categoryId] || null;

          const [result] = await connection.execute(
            `INSERT INTO goods (user_id, name, category_id, category_name, price, buy_time, status, warranty_end, remark, create_time, update_time)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              userId,
              safe(item.name, ''),
              safe(categoryId, null),
              safe(item.categoryName, null),
              item.price != null ? Number(item.price) : null,
              safe(item.buyTime, null),
              safe(Number(item.status) || 1, 1),
              safe(item.warrantyEnd, null),
              safe(item.remark, null),
              safe(item.createTime, new Date().toISOString()),
              safe(item.updateTime, new Date().toISOString())
            ]
          );

          // 插入图片
          if (item.images && item.images.length > 0) {
            for (let imageUrl of item.images) {
              await connection.execute(
                'INSERT INTO goods_images (goods_id, image_url) VALUES (?, ?)',
                [result.insertId, safe(imageUrl, '')]
              );
            }
          }
        }
      }

      await connection.commit();
      connection.release();

      res.json({ code: 0, msg: '备份成功', data: null });
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  } catch (error) {
    console.error('备份数据错误:', error);
    res.status(500).json({ code: 500, msg: '备份失败: ' + error.message, data: null });
  }
}

// 从云端恢复数据
async function restoreData(req, res) {
  try {
    const userId = req.user.userId;

    const [categories] = await pool.execute(
      'SELECT * FROM categories WHERE user_id = ? ORDER BY create_time ASC',
      [userId]
    );

    const [goods] = await pool.execute(
      'SELECT * FROM goods WHERE user_id = ? ORDER BY create_time DESC',
      [userId]
    );

    for (let item of goods) {
      const [images] = await pool.execute(
        'SELECT image_url FROM goods_images WHERE goods_id = ?',
        [item.id]
      );
      item.images = images.map(img => img.image_url);
    }

    res.json({ code: 0, msg: '恢复成功', data: { goods, categories } });
  } catch (error) {
    console.error('恢复数据错误:', error);
    res.status(500).json({ code: 500, msg: '恢复失败', data: null });
  }
}

module.exports = { backupData, restoreData };
