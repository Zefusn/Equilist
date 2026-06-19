const { pool } = require('../config/db');
const fs = require('fs');
const path = require('path');

// 日志文件路径
const LOG_FILE = path.join(__dirname, '..', 'restore.log');

// 写入日志
function logToFile(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}\n`;
  fs.appendFileSync(LOG_FILE, logMessage);
  console.log(message);
}

// 确保参数不含 undefined
function safe(val, fallback) {
  if (val === undefined || val === null) return fallback !== undefined ? fallback : null;
  return val;
}

// 将日期转换为 MySQL DATE 格式 (YYYY-MM-DD)
function formatDate(dateStr) {
  if (!dateStr) return null;
  if (typeof dateStr === 'string' && dateStr.includes('T')) {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }
  return dateStr;
}

// 将日期转换为 MySQL DATETIME 格式 (YYYY-MM-DD HH:MM:SS)
function formatDateTime(dateStr) {
  if (!dateStr) return null;
  if (typeof dateStr === 'string' && dateStr.includes('T')) {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }
  return dateStr;
}

// 备份数据到 backups 表
async function backupData(req, res) {
  try {
    const userId = req.user.userId;
    const { goods, categories } = req.body;

    // 将数据转为 JSON 字符串
    const data = JSON.stringify({ goods, categories });

    // 使用 INSERT ... ON DUPLICATE KEY UPDATE 实现覆盖备份
    await pool.execute(
      `INSERT INTO backups (user_id, data, create_time, update_time)
       VALUES (?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE data = VALUES(data), update_time = NOW()`,
      [userId, data]
    );

    res.json({ code: 0, msg: '备份成功', data: null });
  } catch (error) {
    console.error('备份数据错误:', error);
    res.status(500).json({ code: 500, msg: '备份失败: ' + error.message, data: null });
  }
}

// 从 backups 表恢复数据
async function restoreData(req, res) {
  logToFile('=== 恢复数据开始 ===');
  try {
    const userId = req.user.userId;
    logToFile('用户ID: ' + userId);

    // 从备份表读取数据
    const [rows] = await pool.execute(
      'SELECT data, update_time FROM backups WHERE user_id = ?',
      [userId]
    );
    logToFile('备份数据行数: ' + rows.length);

    if (rows.length === 0) {
      return res.json({ code: 0, msg: '暂无备份数据', data: { goods: [], categories: [], backupTime: null } });
    }

    // MySQL JSON 字段返回的可能是对象或字符串
    logToFile('data 类型: ' + typeof rows[0].data);
    logToFile('data 内容: ' + JSON.stringify(rows[0].data).substring(0, 200));
    let backupData;
    if (typeof rows[0].data === 'string') {
      backupData = JSON.parse(rows[0].data);
    } else if (typeof rows[0].data === 'object') {
      backupData = rows[0].data;
    } else {
      backupData = JSON.parse(String(rows[0].data));
    }
    const backupTime = rows[0].update_time;
    logToFile('解析后备份数据: ' + JSON.stringify(backupData).substring(0, 500));

    // 开始事务，将备份数据写回到实际表中
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // 删除现有数据
      logToFile('删除现有数据...');
      await connection.execute('DELETE FROM goods_images WHERE goods_id IN (SELECT id FROM goods WHERE user_id = ?)', [userId]);
      await connection.execute('DELETE FROM goods WHERE user_id = ?', [userId]);
      await connection.execute('DELETE FROM categories WHERE user_id = ?', [userId]);

      // 恢复分类
      const categoryIdMap = {};
      if (backupData.categories && backupData.categories.length > 0) {
        logToFile('恢复分类数量: ' + backupData.categories.length);
        for (let cat of backupData.categories) {
          logToFile('恢复分类: ' + cat.name + ' create_time: ' + cat.create_time);
          const [result] = await connection.execute(
            'INSERT INTO categories (user_id, name, create_time) VALUES (?, ?, ?)',
            [userId, safe(cat.name, '未分类'), formatDate(cat.create_time) || formatDate(new Date().toISOString())]
          );
          categoryIdMap[cat.id] = result.insertId;
        }
      }

      // 恢复物品
      if (backupData.goods && backupData.goods.length > 0) {
        logToFile('恢复物品数量: ' + backupData.goods.length);
        for (let item of backupData.goods) {
          const categoryId = categoryIdMap[item.category_id] || categoryIdMap[item.categoryId] || null;
          const buyTime = formatDate(item.buy_time || item.buyTime);
          const warrantyEnd = formatDate(item.warranty_end || item.warrantyEnd);
          const createTime = formatDateTime(item.create_time || item.createTime) || formatDateTime(new Date().toISOString());
          const updateTime = formatDateTime(item.update_time || item.updateTime) || formatDateTime(new Date().toISOString());

          logToFile('恢复物品: ' + item.name + ' buyTime:' + buyTime + ' warrantyEnd:' + warrantyEnd + ' createTime:' + createTime);

          const [result] = await connection.execute(
            `INSERT INTO goods (user_id, name, category_id, category_name, price, buy_time, status, warranty_end, remark, create_time, update_time)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              userId,
              safe(item.name, ''),
              safe(categoryId, null),
              safe(item.category_name || item.categoryName, null),
              item.price != null ? Number(item.price) : null,
              buyTime,
              safe(Number(item.status) || 1, 1),
              warrantyEnd,
              safe(item.remark, null),
              createTime,
              updateTime
            ]
          );

          // 恢复图片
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
      logToFile('=== 恢复数据完成 ===');

      res.json({
        code: 0,
        msg: '恢复成功',
        data: {
          goods: backupData.goods || [],
          categories: backupData.categories || [],
          backupTime
        }
      });
    } catch (error) {
      await connection.rollback();
      connection.release();
      logToFile('恢复事务错误: ' + error.message + '\n' + error.stack);
      throw error;
    }
  } catch (error) {
    logToFile('恢复数据错误: ' + error.message + '\n' + error.stack);
    res.status(500).json({ code: 500, msg: '恢复失败: ' + error.message, data: null });
  }
}

// 获取备份信息（可选，用于显示上次备份时间）
async function getBackupInfo(req, res) {
  try {
    const userId = req.user.userId;

    const [rows] = await pool.execute(
      'SELECT update_time FROM backups WHERE user_id = ?',
      [userId]
    );

    if (rows.length === 0) {
      return res.json({ code: 0, data: { hasBackup: false, backupTime: null } });
    }

    res.json({
      code: 0,
      data: {
        hasBackup: true,
        backupTime: rows[0].update_time
      }
    });
  } catch (error) {
    console.error('获取备份信息错误:', error);
    res.status(500).json({ code: 500, msg: '获取备份信息失败', data: null });
  }
}

module.exports = { backupData, restoreData, getBackupInfo };
