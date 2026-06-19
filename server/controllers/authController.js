const axios = require('axios');
const { pool } = require('../config/db');
const { generateToken } = require('../config/jwt');
require('dotenv').config();

// 微信登录
async function wxLogin(req, res) {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({
        code: 400,
        msg: '缺少code参数',
        data: null
      });
    }

    // 调用微信接口获取openid
    const wxUrl = `https://api.weixin.qq.com/sns/jscode2session?appid=${process.env.WX_APPID}&secret=${process.env.WX_SECRET}&js_code=${code}&grant_type=authorization_code`;

    const wxResponse = await axios.get(wxUrl);
    const { openid, session_key } = wxResponse.data;

    if (!openid) {
      return res.status(400).json({
        code: 400,
        msg: '微信登录失败：无法获取openid',
        data: null
      });
    }

    // 查询用户是否已存在
    const [users] = await pool.execute(
      'SELECT * FROM users WHERE openid = ?',
      [openid]
    );

    let user;
    if (users.length === 0) {
      // 新用户，创建记录
      const [result] = await pool.execute(
        'INSERT INTO users (openid, session_key, nickname, avatar, create_time) VALUES (?, ?, ?, ?, NOW())',
        [openid, session_key, '微信用户', '']
      );

      user = {
        id: result.insertId,
        openid,
        nickname: '微信用户',
        avatar: ''
      };
    } else {
      // 老用户，更新session_key
      user = users[0];
      await pool.execute(
        'UPDATE users SET session_key = ?, update_time = NOW() WHERE id = ?',
        [session_key, user.id]
      );
    }

    // 生成JWT token
    const token = generateToken({
      userId: user.id,
      openid: user.openid
    });

    res.json({
      code: 0,
      msg: '登录成功',
      data: {
        token,
        userInfo: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar
        }
      }
    });
  } catch (error) {
    console.error('微信登录错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 获取用户信息
async function getProfile(req, res) {
  try {
    const userId = req.user.userId;

    const [users] = await pool.execute(
      'SELECT id, nickname, avatar, create_time FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        code: 404,
        msg: '用户不存在',
        data: null
      });
    }

    res.json({
      code: 0,
      msg: 'success',
      data: users[0]
    });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

// 更新用户信息
async function updateProfile(req, res) {
  try {
    const userId = req.user.userId;
    const { nickname, avatar } = req.body;

    await pool.execute(
      'UPDATE users SET nickname = ?, avatar = ?, update_time = NOW() WHERE id = ?',
      [nickname, avatar, userId]
    );

    res.json({
      code: 0,
      msg: '更新成功',
      data: null
    });
  } catch (error) {
    console.error('更新用户信息错误:', error);
    res.status(500).json({
      code: 500,
      msg: '服务器内部错误',
      data: null
    });
  }
}

module.exports = {
  wxLogin,
  getProfile,
  updateProfile
};
