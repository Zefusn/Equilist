<script>
import { startDateChangeListener } from '@/utils/common.js'

export default {
  onLaunch() {
    // 检查登录态
    this.checkLogin()
    // 启动日期变化监听
    this.initDateChangeListener()
  },
  onShow() {},
  onHide() {},
  methods: {
    checkLogin() {
      // 检查本地是否有加密的登录态
      const token = uni.getStorageSync('hw_token')
      if (token) {
        // 有token，设置全局登录状态
        this.globalData.isLogin = true
      }
    },

    /**
     * 初始化日期变化监听器
     * 当日期变化时（跨过零点），设置全局标记，页面 onShow 时会检测并刷新
     */
    initDateChangeListener() {
      this.globalData.stopDateChangeListener = startDateChangeListener((newDate) => {
        console.log('[App] 日期变化，触发全局刷新:', newDate)
        // 设置全局标记，页面 onShow 时会检测
        this.globalData.dateChanged = true
        this.globalData.lastDate = newDate
      })
      // 记录当前日期
      this.globalData.lastDate = new Date().toISOString().slice(0, 10)
    }
  },
  globalData: {
    isLogin: false,
    userInfo: null,
    dateChanged: false,
    lastDate: '',
    stopDateChangeListener: null
  }
}
</script>

<style>
/* 全局样式 */
page {
  background-color: #F2F2F7;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Helvetica Neue', sans-serif;
  color: #1C1C1E;
  font-size: 28rpx;
  line-height: 1.5;
}

/* 全局变量 */
:root {
  --primary: #007AFF;
  --success: #34C759;
  --warning: #FF9500;
  --danger: #FF3B30;
  --bg: #F2F2F7;
  --card: #FFFFFF;
  --gray-1: #E5E5EA;
  --gray-2: #C7C7CC;
  --gray-3: #8E8E93;
  --text: #1C1C1E;
  --text-secondary: #3C3C43;
  --text-tertiary: #8E8E93;
}

/* 通用样式 */
.container {
  min-height: 100vh;
  background-color: #F2F2F7;
}

.card {
  background-color: #FFFFFF;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
  margin: 24rpx;
  padding: 24rpx;
}

.btn-primary {
  background-color: #007AFF;
  color: #FFFFFF;
  border-radius: 999rpx;
  font-size: 32rpx;
  font-weight: 600;
  text-align: center;
  padding: 24rpx 48rpx;
}

.btn-primary:active {
  opacity: 0.8;
  transform: scale(0.98);
}

.btn-danger {
  background-color: #FF3B30;
  color: #FFFFFF;
  border-radius: 999rpx;
  font-size: 32rpx;
  font-weight: 600;
  text-align: center;
  padding: 24rpx 48rpx;
}

.btn-danger:active {
  opacity: 0.8;
  transform: scale(0.98);
}

/* 分割线 */
.divider {
  height: 1rpx;
  background-color: #E5E5EA;
  margin: 0 24rpx;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120rpx 48rpx;
}

.empty-icon {
  font-size: 120rpx;
  color: #C7C7CC;
  margin-bottom: 24rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #8E8E93;
}
</style>
