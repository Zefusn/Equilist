/**
 * 系统信息工具（兼容新旧API）
 */

/**
 * 获取状态栏高度
 * @returns {number}
 */
export const getStatusBarHeight = () => {
  try {
    // 新API优先
    if (uni.getWindowInfo) {
      const windowInfo = uni.getWindowInfo()
      return windowInfo.statusBarHeight || 20
    }
    // 旧API兜底
    const sysInfo = uni.getSystemInfoSync()
    return sysInfo.statusBarHeight || 20
  } catch (e) {
    return 20
  }
}

/**
 * 获取窗口信息
 * @returns {object}
 */
export const getWindowSize = () => {
  try {
    if (uni.getWindowInfo) {
      const info = uni.getWindowInfo()
      return {
        windowWidth: info.windowWidth,
        windowHeight: info.windowHeight
      }
    }
    const info = uni.getSystemInfoSync()
    return {
      windowWidth: info.windowWidth,
      windowHeight: info.windowHeight
    }
  } catch (e) {
    return {
      windowWidth: 375,
      windowHeight: 667
    }
  }
}

export default {
  getStatusBarHeight,
  getWindowSize
}
