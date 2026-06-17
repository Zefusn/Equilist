<template>
  <view class="container">
    <!-- 顶部导航栏 -->
    <view class="nav-bar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="nav-content">
        <text class="nav-title">设置</text>
      </view>
    </view>

    <scroll-view scroll-y class="settings-scroll">
      <!-- 账号区域 -->
      <view class="settings-group">
        <view class="group-title">账号</view>
        <view class="settings-item" @tap="handleLogin">
          <view class="item-left">
            <image
              class="avatar"
              :src="userInfo.avatar || '/static/default-avatar.png'"
              mode="aspectFill"
            />
            <view class="user-info">
              <text class="nickname">{{ userInfo.nickname || '点击登录' }}</text>
              <text class="login-status">{{ isLogin ? '已登录' : '游客模式' }}</text>
            </view>
          </view>
          <text class="item-arrow">›</text>
        </view>
      </view>

      <!-- 数据管理 -->
      <view class="settings-group">
        <view class="group-title">数据管理</view>
        <view class="settings-item" @tap="cloudBackup">
          <view class="item-left">
            <image class="item-icon-img" src="/static/icon/cloud.png" mode="aspectFit" />
            <text class="item-label">云端数据备份</text>
          </view>
          <view class="item-right">
            <text class="item-hint">登录后可用</text>
            <text class="item-arrow">›</text>
          </view>
        </view>
        <view class="settings-item" @tap="exportData">
          <view class="item-left">
            <image class="item-icon-img" src="/static/icon/export.png" mode="aspectFit" />
            <text class="item-label">数据导出</text>
          </view>
          <text class="item-arrow">›</text>
        </view>
        <view class="settings-item" @tap="clearLocalData">
          <view class="item-left">
            <image class="item-icon-img" src="/static/icon/trash.png" mode="aspectFit" />
            <text class="item-label">清空本地数据</text>
          </view>
          <text class="item-arrow">›</text>
        </view>
      </view>

      <!-- 消息设置 -->
      <view class="settings-group">
        <view class="group-title">消息设置</view>
        <view class="settings-item">
          <view class="item-left">
            <image class="item-icon-img" src="/static/icon/bell.png" mode="aspectFit" />
            <text class="item-label">保修到期提醒</text>
          </view>
          <switch
            class="item-switch"
            :checked="settings.warrantyReminder"
            @change="toggleWarrantyReminder"
            color="#007AFF"
          />
        </view>
        <view class="settings-item">
          <view class="item-left">
            <image class="item-icon-img" src="/static/icon/notification.png" mode="aspectFit" />
            <text class="item-label">资产动态通知</text>
          </view>
          <switch
            class="item-switch"
            :checked="settings.assetNotification"
            @change="toggleAssetNotification"
            color="#007AFF"
          />
        </view>
      </view>

      <!-- 系统设置 -->
      <view class="settings-group">
        <view class="group-title">系统设置</view>
        <view class="settings-item" @tap="showAbout">
          <view class="item-left">
            <image class="item-icon-img" src="/static/icon/info.png" mode="aspectFit" />
            <text class="item-label">关于我们</text>
          </view>
          <text class="item-arrow">›</text>
        </view>
        <view class="settings-item">
          <view class="item-left">
            <image class="item-icon-img" src="/static/icon/gear.png" mode="aspectFit" />
            <text class="item-label">当前版本</text>
          </view>
          <text class="item-value">v1.0.0</text>
        </view>
      </view>

      <!-- 退出登录 -->
      <view class="logout-section" v-if="isLogin">
        <view class="logout-btn" @tap="logout">
          <text class="logout-text">退出登录</text>
        </view>
      </view>

      <!-- 底部间距 -->
      <view class="bottom-spacer"></view>
    </scroll-view>

    <!-- 关于弹窗 -->
    <view class="modal-mask" v-if="showAboutModal" @tap="showAboutModal = false">
      <view class="modal-container" @tap.stop>
        <view class="modal-icon">
          <text class="app-icon">恒</text>
        </view>
        <text class="modal-title">衡物</text>
        <text class="modal-version">版本 1.0.0</text>
        <text class="modal-desc">个人资产管理助手</text>
        <text class="modal-desc">记录每一件物品的价值</text>
        <view class="modal-btn" @tap="showAboutModal = false">
          <text>好的</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getStatusBarHeight } from '@/utils/system.js'

export default {
  data() {
    return {
      statusBarHeight: 0,
      isLogin: false,
      userInfo: {
        avatar: '',
        nickname: ''
      },
      settings: {
        warrantyReminder: true,
        assetNotification: false
      },
      showAboutModal: false
    }
  },
  onLoad() {
    this.statusBarHeight = getStatusBarHeight()
    this.loadUserInfo()
    this.loadSettings()
  },
  onShow() {
    this.loadUserInfo()
  },
  methods: {

    loadUserInfo() {
      try {
        const app = getApp()
        this.isLogin = app.globalData.isLogin || false

        if (this.isLogin) {
          const userInfo = uni.getStorageSync('hw_user_info')
          if (userInfo) {
            this.userInfo = typeof userInfo === 'string' ? JSON.parse(userInfo) : userInfo
          }
        }
      } catch (e) {
        console.error('读取用户信息失败:', e)
      }
    },

    loadSettings() {
      try {
        const settings = uni.getStorageSync('hw_settings')
        if (settings) {
          this.settings = { ...this.settings, ...settings }
        }
      } catch (e) {
        console.error('读取设置失败:', e)
      }
    },

    saveSettings() {
      try {
        uni.setStorageSync('hw_settings', this.settings)
      } catch (e) {
        console.error('保存设置失败:', e)
      }
    },

    handleLogin() {
      if (this.isLogin) {
        // 已登录，可以查看个人信息或切换账号
        return
      }

      // 未登录，弹出登录确认
      uni.showModal({
        title: '登录提示',
        content: '使用微信授权登录，数据将云端同步，多设备可用',
        confirmText: '微信登录',
        confirmColor: '#007AFF',
        success: (res) => {
          if (res.confirm) {
            this.doWxLogin()
          }
        }
      })
    },

    doWxLogin() {
      // 模拟微信登录
      uni.showLoading({ title: '登录中...' })

      // 实际项目中调用 wx.login 获取 code，再调用后端接口
      setTimeout(() => {
        const mockUserInfo = {
          avatar: '',
          nickname: '微信用户'
        }

        // 保存登录态
        uni.setStorageSync('hw_token', 'mock_token_' + Date.now())
        uni.setStorageSync('hw_user_info', mockUserInfo)

        const app = getApp()
        app.globalData.isLogin = true
        app.globalData.userInfo = mockUserInfo

        this.isLogin = true
        this.userInfo = mockUserInfo

        uni.hideLoading()
        uni.showToast({
          title: '登录成功',
          icon: 'success'
        })
      }, 1500)
    },

    cloudBackup() {
      if (!this.isLogin) {
        uni.showToast({
          title: '请先登录',
          icon: 'none'
        })
        return
      }

      uni.showToast({
        title: '备份功能开发中',
        icon: 'none'
      })
    },

    exportData() {
      uni.showLoading({ title: '导出中...' })

      try {
        const goodsList = uni.getStorageSync('hw_goods') || []
        const categories = uni.getStorageSync('hw_categories') || []

        const exportData = {
          goods: goodsList,
          categories: categories,
          exportTime: new Date().toISOString()
        }

        // 实际项目中应该调用接口导出或生成文件
        setTimeout(() => {
          uni.hideLoading()
          uni.showModal({
            title: '导出成功',
            content: `已导出 ${goodsList.length} 条物品数据`,
            showCancel: false,
            confirmText: '好的'
          })
        }, 1000)
      } catch (e) {
        uni.hideLoading()
        uni.showToast({
          title: '导出失败',
          icon: 'none'
        })
      }
    },

    async clearLocalData() {
      const confirmed = await new Promise(resolve => {
        uni.showModal({
          title: '清空本地数据',
          content: '此操作将清空所有本地数据，包括物品、分类等信息，且无法恢复。确认清空吗？',
          confirmText: '清空',
          confirmColor: '#FF3B30',
          success: (res) => {
            resolve(res.confirm)
          }
        })
      })

      if (confirmed) {
        try {
          uni.removeStorageSync('hw_goods')
          uni.removeStorageSync('hw_categories')

          uni.showToast({
            title: '已清空',
            icon: 'success'
          })
        } catch (e) {
          uni.showToast({
            title: '操作失败',
            icon: 'none'
          })
        }
      }
    },

    toggleWarrantyReminder(e) {
      this.settings.warrantyReminder = e.detail.value
      this.saveSettings()
    },

    toggleAssetNotification(e) {
      this.settings.assetNotification = e.detail.value
      this.saveSettings()
    },

    showAbout() {
      this.showAboutModal = true
    },

    async logout() {
      const confirmed = await new Promise(resolve => {
        uni.showModal({
          title: '退出登录',
          content: '退出后本地数据将保留，云端数据不会删除。确认退出吗？',
          confirmText: '退出',
          confirmColor: '#FF3B30',
          success: (res) => {
            resolve(res.confirm)
          }
        })
      })

      if (confirmed) {
        try {
          // 清除登录态
          uni.removeStorageSync('hw_token')
          uni.removeStorageSync('hw_user_info')

          const app = getApp()
          app.globalData.isLogin = false
          app.globalData.userInfo = null

          this.isLogin = false
          this.userInfo = {
            avatar: '',
            nickname: ''
          }

          uni.showToast({
            title: '已退出登录',
            icon: 'success'
          })
        } catch (e) {
          console.error('退出登录失败:', e)
        }
      }
    }
  }
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background-color: #F2F2F7;
  padding-bottom: 120rpx;
}

/* 导航栏 */
.nav-bar {
  background-color: #FFFFFF;
  border-bottom: 1rpx solid #E5E5EA;
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-content {
  padding: 24rpx 32rpx;
  text-align: center;
}

.nav-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #1C1C1E;
}

/* 设置滚动区域 */
.settings-scroll {
  height: calc(100vh - 200rpx);
}

/* 设置分组 */
.settings-group {
  margin-top: 20rpx;
  background-color: #FFFFFF;
}

.group-title {
  font-size: 24rpx;
  color: #8E8E93;
  text-transform: uppercase;
  padding: 24rpx 32rpx 12rpx;
}

/* 设置项 */
.settings-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 32rpx;
  border-bottom: 1rpx solid #F2F2F7;
  min-height: 96rpx;
}

.settings-item:last-child {
  border-bottom: none;
}

.settings-item:active {
  background-color: #F8F8FA;
}

.item-left {
  display: flex;
  align-items: center;
  flex: 1;
}

.item-icon {
  width: 56rpx;
  height: 56rpx;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  font-size: 28rpx;
}

.item-icon.blue {
  background-color: rgba(0, 122, 255, 0.1);
  color: #007AFF;
}

.item-icon.green {
  background-color: rgba(52, 199, 89, 0.1);
  color: #34C759;
}

.item-icon.red {
  background-color: rgba(255, 59, 48, 0.1);
  color: #FF3B30;
}

.item-icon.orange {
  background-color: rgba(255, 149, 0, 0.1);
  color: #FF9500;
}

.item-icon.purple {
  background-color: rgba(175, 82, 222, 0.1);
  color: #AF52DE;
}

.item-icon.gray {
  background-color: rgba(142, 142, 147, 0.1);
  color: #8E8E93;
}

.item-icon-img {
  width: 56rpx;
  height: 56rpx;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.item-label {
  font-size: 30rpx;
  color: #1C1C1E;
}

.item-right {
  display: flex;
  align-items: center;
}

.item-hint {
  font-size: 26rpx;
  color: #8E8E93;
  margin-right: 12rpx;
}

.item-value {
  font-size: 28rpx;
  color: #8E8E93;
}

.item-arrow {
  font-size: 36rpx;
  color: #C7C7CC;
  font-weight: 300;
}

.item-switch {
  transform: scale(0.85);
}

/* 头像区域 */
.avatar {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background-color: #F2F2F7;
  margin-right: 24rpx;
}

.user-info {
  display: flex;
  flex-direction: column;
}

.nickname {
  font-size: 32rpx;
  font-weight: 600;
  color: #1C1C1E;
  margin-bottom: 4rpx;
}

.login-status {
  font-size: 24rpx;
  color: #8E8E93;
}

/* 退出登录 */
.logout-section {
  margin-top: 40rpx;
  padding: 0 24rpx;
}

.logout-btn {
  background-color: #FFFFFF;
  border-radius: 20rpx;
  padding: 28rpx;
  text-align: center;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.logout-btn:active {
  background-color: #F8F8FA;
}

.logout-text {
  font-size: 30rpx;
  color: #FF3B30;
  font-weight: 500;
}

/* 关于弹窗 */
.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-container {
  width: 600rpx;
  background-color: #FFFFFF;
  border-radius: 24rpx;
  padding: 48rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.modal-icon {
  width: 120rpx;
  height: 120rpx;
  border-radius: 28rpx;
  background: linear-gradient(135deg, #007AFF 0%, #5856D6 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24rpx;
}

.app-icon {
  font-size: 56rpx;
  font-weight: 700;
  color: #FFFFFF;
}

.modal-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #1C1C1E;
  margin-bottom: 8rpx;
}

.modal-version {
  font-size: 26rpx;
  color: #8E8E93;
  margin-bottom: 24rpx;
}

.modal-desc {
  font-size: 28rpx;
  color: #3C3C43;
  margin-bottom: 8rpx;
}

.modal-btn {
  width: 100%;
  background-color: #007AFF;
  border-radius: 999rpx;
  padding: 24rpx;
  text-align: center;
  margin-top: 32rpx;
}

.modal-btn:active {
  opacity: 0.8;
}

.modal-btn text {
  font-size: 30rpx;
  font-weight: 600;
  color: #FFFFFF;
}

/* 底部间距 */
.bottom-spacer {
  height: 40rpx;
}
</style>
