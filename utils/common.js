/**
 * 公共工具函数
 */

// ==================== 日期变化监听 ====================

/**
 * 获取当前日期字符串 YYYY-MM-DD
 * @returns {string}
 */
export const getCurrentDateStr = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 记录当前日期，用于检测日期变化（延迟初始化）
let currentDate = ''

/**
 * 计算距离下一个零点的毫秒数
 * @returns {number}
 */
export const getMsToNextMidnight = () => {
  const now = new Date()
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return tomorrow.getTime() - now.getTime()
}

/**
 * 启动日期变化监听器
 * 当日期变化时（跨过零点），触发回调函数
 * @param {Function} onDateChange - 日期变化时的回调函数
 * @returns {Function} - 停止监听的函数
 */
export const startDateChangeListener = (onDateChange) => {
  let timer = null

  // 首次调用时初始化 currentDate
  if (!currentDate) {
    currentDate = getCurrentDateStr()
  }

  const checkDateChange = () => {
    const newDate = getCurrentDateStr()
    if (newDate !== currentDate) {
      currentDate = newDate
      console.log('[DateChangeListener] 日期变化:', newDate)
      if (typeof onDateChange === 'function') {
        onDateChange(newDate)
      }
    }
    // 设置下一个检查点：距离下一个零点
    timer = setTimeout(checkDateChange, getMsToNextMidnight())
  }

  // 启动检查
  checkDateChange()

  // 返回停止函数
  return () => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }
}

/**
 * 格式化日期
 * @param {Date|string|number} date - 日期对象或时间戳
 * @param {string} format - 格式化模板，如 'YYYY-MM-DD'
 * @returns {string}
 */
export const formatDate = (date, format = 'YYYY-MM-DD') => {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  const seconds = String(d.getSeconds()).padStart(2, '0')

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds)
}

/**
 * 格式化金额
 * @param {number} amount - 金额
 * @param {number} decimals - 小数位数
 * @returns {string}
 */
export const formatAmount = (amount, decimals = 2) => {
  if (amount === null || amount === undefined) return '0.00'
  return Number(amount).toFixed(decimals)
}

/**
 * 防抖函数
 * @param {Function} fn - 需要防抖的函数
 * @param {number} delay - 延迟时间（毫秒）
 * @returns {Function}
 */
export const debounce = (fn, delay = 300) => {
  let timer = null
  return function (...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn.apply(this, args)
    }, delay)
  }
}

/**
 * 节流函数
 * @param {Function} fn - 需要节流的函数
 * @param {number} interval - 间隔时间（毫秒）
 * @returns {Function}
 */
export const throttle = (fn, interval = 300) => {
  let lastTime = 0
  return function (...args) {
    const now = Date.now()
    if (now - lastTime >= interval) {
      lastTime = now
      fn.apply(this, args)
    }
  }
}

/**
 * 生成唯一ID
 * @returns {string}
 */
export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}

/**
 * 物品状态映射
 */
export const GOODS_STATUS = {
  1: { text: '在用', color: '#34C759', bgColor: 'rgba(52, 199, 89, 0.1)' },
  2: { text: '闲置', color: '#FF9500', bgColor: 'rgba(255, 149, 0, 0.1)' },
  3: { text: '维修', color: '#007AFF', bgColor: 'rgba(0, 122, 255, 0.1)' },
  4: { text: '售出', color: '#8E8E93', bgColor: 'rgba(142, 142, 147, 0.1)' },
  5: { text: '报废', color: '#FF3B30', bgColor: 'rgba(255, 59, 48, 0.1)' }
}

/**
 * 获取状态文本
 * @param {number} status - 状态码
 * @returns {string}
 */
export const getStatusText = (status) => {
  return GOODS_STATUS[status]?.text || '未知'
}

/**
 * 获取状态颜色
 * @param {number} status - 状态码
 * @returns {string}
 */
export const getStatusColor = (status) => {
  return GOODS_STATUS[status]?.color || '#8E8E93'
}

/**
 * 获取状态背景色
 * @param {number} status - 状态码
 * @returns {string}
 */
export const getStatusBgColor = (status) => {
  return GOODS_STATUS[status]?.bgColor || 'rgba(142, 142, 147, 0.1)'
}

/**
 * 计算使用天数
 * @param {string} buyTime - 购入日期 YYYY-MM-DD 或 ISO 格式
 * @returns {number} - 使用天数（最少1天）
 */
export const calcUseDays = (buyTime) => {
  if (!buyTime) return 0
  // 统一取日期部分 YYYY-MM-DD，避免时区问题
  const dateStr = typeof buyTime === 'string' ? buyTime.substring(0, 10) : buyTime
  const parts = String(dateStr).split('-')
  if (parts.length !== 3) return 0
  const buyDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]))
  const now = new Date()
  // 去掉时分秒，只算日期差
  buyDate.setHours(0, 0, 0, 0)
  now.setHours(0, 0, 0, 0)
  const diffMs = now.getTime() - buyDate.getTime()
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  return Math.max(days, 1) // 至少算1天
}

/**
 * 计算日均成本
 * @param {number} price - 购入价格
 * @param {string} buyTime - 购入日期
 * @returns {number|null} - 日均成本，无法计算返回null
 */
export const calcDailyCost = (price, buyTime) => {
  if (!price || !buyTime) return null
  const p = parseFloat(price)
  if (isNaN(p) || p <= 0) return null
  const days = calcUseDays(buyTime)
  if (days <= 0) return null
  return p / days
}

/**
 * 格式化日均成本显示
 * @param {number} price - 购入价格
 * @param {string} buyTime - 购入日期
 * @returns {string} - 格式化后的文本，如 "¥12.5/天"
 */
export const formatDailyCost = (price, buyTime) => {
  const cost = calcDailyCost(price, buyTime)
  if (cost === null) return ''
  if (cost < 0.01) return '< ¥0.01/天'
  return '¥' + cost.toFixed(2) + '/天'
}

/**
 * 计算使用天数的友好显示
 * @param {string} buyTime - 购入日期
 * @returns {string} - 如 "已使用 128 天"
 */
export const formatUseDays = (buyTime) => {
  if (!buyTime) return ''
  const days = calcUseDays(buyTime)
  return '已使用 ' + days + ' 天'
}

/**
 * 显示确认弹窗
 * @param {string} title - 标题
 * @param {string} content - 内容
 * @returns {Promise<boolean>}
 */
export const showConfirm = (title, content) => {
  return new Promise((resolve) => {
    uni.showModal({
      title,
      content,
      confirmColor: '#007AFF',
      success: (res) => {
        resolve(res.confirm)
      }
    })
  })
}

/**
 * 显示加载提示
 * @param {string} title - 提示文本
 */
export const showLoading = (title = '加载中...') => {
  uni.showLoading({ title, mask: true })
}

/**
 * 隐藏加载提示
 */
export const hideLoading = () => {
  uni.hideLoading()
}

/**
 * 显示成功提示
 * @param {string} title - 提示文本
 */
export const showSuccess = (title) => {
  uni.showToast({ title, icon: 'success' })
}

/**
 * 显示错误提示
 * @param {string} title - 提示文本
 */
export const showError = (title) => {
  uni.showToast({ title, icon: 'none' })
}

export default {
  // 日期变化监听
  getCurrentDateStr,
  getMsToNextMidnight,
  startDateChangeListener,
  // 日期格式化
  formatDate,
  formatAmount,
  debounce,
  throttle,
  generateId,
  GOODS_STATUS,
  getStatusText,
  getStatusColor,
  getStatusBgColor,
  calcUseDays,
  calcDailyCost,
  formatDailyCost,
  formatUseDays,
  showConfirm,
  showLoading,
  hideLoading,
  showSuccess,
  showError
}
