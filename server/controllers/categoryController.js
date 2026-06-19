const { pool } = require('../config/db');

// 获取分类列表
async function getCategoryList(req, res) {
  try {
    const userId = req.user.userId;

    const [categories] = await pool.execute(
      'SELECT * FROM categories WHERE user_id = ? ORDER BY create_time ASC',
      [userId]
    );

    res.json({
      code: 0,
      msg: 'success',
      data: categories
    });
  } catch (error) {
    console.error('获取分类列表错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 创建分类
async function createCategory(req, res) {
  try {
    const userId = req.user.userId;
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        code: 400,
        msg: '分类名称不能为空',
        data: null
      });
    }

    // 检查是否已存在
    const [existing] = await pool.execute(
      'SELECT id FROM categories WHERE user_id = ? AND name = ?',
      [userId, name]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        code: 400,
        msg: '分类已存在',
        data: null
      });
    }

    const [result] = await pool.execute(
      'INSERT INTO categories (user_id, name, create_time) VALUES (?, ?, NOW())',
      [userId, name]
    );

    res.json({
      code: 0,
      msg: '创建成功',
      data: { id: result.insertId, name }
    });
  } catch (error) {
    console.error('创建分类错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 更新分类
async function updateCategory(req, res) {
  try {
    const userId = req.user.userId;
    const categoryId = req.params.id;
    const { name } = req.body;

    // 验证分类归属
    const [existing] = await pool.execute(
      'SELECT id FROM categories WHERE id = ? AND user_id = ?',
      [categoryId, userId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        code: 404,
        msg: '分类不存在',
        data: null
      });
    }

    await pool.execute(
      'UPDATE categories SET name = ? WHERE id = ?',
      [name, categoryId]
    );

    res.json({
      code: 0,
      msg: '更新成功',
      data: null
    });
  } catch (error) {
    console.error('更新分类错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 删除分类
async function deleteCategory(req, res) {
  try {
    const userId = req.user.userId;
    const categoryId = req.params.id;

    // 验证分类归属
    const [existing] = await pool.execute(
      'SELECT id FROM categories WHERE id = ? AND user_id = ?',
      [categoryId, userId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        code: 404,
        msg: '分类不存在',
        data: null
      });
    }

    // 检查是否有物品使用此分类
    const [goodsUsingCategory] = await pool.execute(
      'SELECT COUNT(*) as count FROM goods WHERE category_id = ? AND user_id = ?',
      [categoryId, userId]
    );

    if (goodsUsingCategory[0].count > 0) {
      return res.status(400).json({
        code: 400,
        msg: '该分类下还有物品，无法删除',
        data: null
      });
    }

    await pool.execute('DELETE FROM categories WHERE id = ?', [categoryId]);

    res.json({
      code: 0,
      msg: '删除成功',
      data: null
    });
  } catch (error) {
    console.error('删除分类错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

module.exports = {
  getCategoryList,
  createCategory,
  updateCategory,
  deleteCategory
};
