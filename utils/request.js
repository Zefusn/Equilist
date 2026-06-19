/**
 * 网络请求封装
 * 包含：请求拦截、签名、加密、错误处理
 */

const BASE_URL = 'https://www.w.luckymax.cn' // 服务器地址

// 请求拦截器
const requestInterceptor = (config) => {
  // 获取token
  const token = uni.getStorageSync('hw_token')
  if (token) {
    config.header['Authorization'] = `Bearer ${token}`
  }

  // 添加签名
  const timestamp = Date.now()
  const nonce = generateNonce()
  config.header['X-Timestamp'] = timestamp
  config.header['X-Nonce'] = nonce

  // 生成签名（需要根据实际密钥实现）
  // config.header['X-Sign'] = generateSign(config.data, timestamp, nonce)

  return config
}

// 生成随机字符串
const generateNonce = (length = 32) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

// 封装请求方法
const request = (options) => {
  return new Promise((resolve, reject) => {
    const config = {
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        ...options.header
      }
    }

    // 执行请求拦截
    const interceptedConfig = requestInterceptor(config)

    uni.request({
      ...interceptedConfig,
      success: (res) => {
        const data = res.data
        // 优先检查业务状态码
        if (data && data.code === 0) {
          resolve(data.data)
        } else if (data && data.code === 401) {
          // token失效，清除登录态
          uni.removeStorageSync('hw_token')
          uni.removeStorageSync('hw_user_info')
          uni.showToast({
            title: '登录已过期，请重新登录',
            icon: 'none'
          })
          reject(new Error('登录已过期'))
        } else if (data && data.msg) {
          uni.showToast({
            title: data.msg,
            icon: 'none'
          })
          reject(new Error(data.msg))
        } else {
          uni.showToast({
            title: '请求失败(' + res.statusCode + ')',
            icon: 'none'
          })
          reject(new Error('请求失败'))
        }
      },
      fail: (err) => {
        uni.showToast({
          title: '网络连接失败',
          icon: 'none'
        })
        reject(err)
      }
    })
  })
}

// GET请求
export const get = (url, data) => {
  return request({ url, method: 'GET', data })
}

// POST请求
export const post = (url, data) => {
  return request({ url, method: 'POST', data })
}

// PUT请求
export const put = (url, data) => {
  return request({ url, method: 'PUT', data })
}

// DELETE请求
export const del = (url, data) => {
  return request({ url, method: 'DELETE', data })
}

export { BASE_URL }

export default {
  get,
  post,
  put,
  del
}
