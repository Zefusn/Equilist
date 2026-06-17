/**
 * 加密工具类
 * 用于本地数据加密存储、请求参数加密等
 */

// AES加密密钥（实际项目中应从安全配置获取）
const SECRET_KEY = 'hengwu_secret_key_2024'

/**
 * 简单加密方法（实际项目应使用AES等对称加密）
 * @param {string} data - 需要加密的数据
 * @returns {string} - 加密后的字符串
 */
export const encrypt = (data) => {
  if (!data) return ''
  try {
    // 简单的Base64编码 + 字符偏移（实际项目应使用AES）
    const str = typeof data === 'string' ? data : JSON.stringify(data)
    return uni.arrayBufferToBase64(
      new Uint8Array(
        str.split('').map((char, i) => {
          return char.charCodeAt(0) ^ SECRET_KEY.charCodeAt(i % SECRET_KEY.length)
        })
      )
    )
  } catch (e) {
    console.error('加密失败:', e)
    return ''
  }
}

/**
 * 简单解密方法
 * @param {string} encryptedData - 加密的数据
 * @returns {string} - 解密后的字符串
 */
export const decrypt = (encryptedData) => {
  if (!encryptedData) return ''
  try {
    const buffer = uni.base64ToArrayBuffer(encryptedData)
    const arr = new Uint8Array(buffer)
    const result = arr.map((byte, i) => {
      return String.fromCharCode(byte ^ SECRET_KEY.charCodeAt(i % SECRET_KEY.length))
    }).join('')
    return result
  } catch (e) {
    console.error('解密失败:', e)
    return ''
  }
}

/**
 * 加密存储到本地
 * @param {string} key - 存储键名
 * @param {any} value - 存储值
 */
export const setEncryptedStorage = (key, value) => {
  try {
    const encrypted = encrypt(value)
    uni.setStorageSync(key, encrypted)
  } catch (e) {
    console.error('加密存储失败:', e)
  }
}

/**
 * 从本地读取并解密
 * @param {string} key - 存储键名
 * @returns {any} - 解密后的值
 */
export const getDecryptedStorage = (key) => {
  try {
    const encrypted = uni.getStorageSync(key)
    if (!encrypted) return null
    const decrypted = decrypt(encrypted)
    try {
      return JSON.parse(decrypted)
    } catch {
      return decrypted
    }
  } catch (e) {
    console.error('读取解密数据失败:', e)
    return null
  }
}

/**
 * 清除加密存储
 * @param {string} key - 存储键名
 */
export const removeEncryptedStorage = (key) => {
  uni.removeStorageSync(key)
}

export default {
  encrypt,
  decrypt,
  setEncryptedStorage,
  getDecryptedStorage,
  removeEncryptedStorage
}
