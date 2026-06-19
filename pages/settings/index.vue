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
        <!-- 未登录：点击弹出登录 -->
        <view class="settings-item" v-if="!isLogin" @tap="showLoginModal = true">
          <view class="item-left">
            <image class="avatar" src="/static/default-avatar.png" mode="aspectFill" />
            <view class="user-info">
              <text class="nickname">点击登录</text>
            </view>
          </view>
          <text class="item-arrow">›</text>
        </view>
        <!-- 已登录 -->
        <view class="settings-item" v-else>
          <view class="item-left">
            <image class="avatar" :src="getAvatarUrl()" mode="aspectFill" />
            <view class="user-info">
              <text class="nickname">{{ userInfo.nickname }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 登录弹窗：头像+昵称一起获取 -->
      <view class="modal-mask" v-if="showLoginModal" @tap="showLoginModal = false">
        <view class="login-modal" @tap.stop>
          <text class="login-modal-title">欢迎使用衡物</text>
          <text class="login-modal-desc">请选择头像和设置昵称</text>
          <button class="avatar-btn-login" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
            <image class="avatar-login" :src="loginForm.avatar || '/static/default-avatar.png'" mode="aspectFill" />
          </button>
          <text class="avatar-tip">点击选择头像</text>
          <view class="nickname-row">
            <text class="nickname-label">昵称</text>
            <input
              class="nickname-input-login"
              type="nickname"
              v-model="loginForm.nickname"
              placeholder="点击获取微信昵称"
              placeholder-style="color: #C7C7CC"
            />
          </view>
          <view class="login-confirm-btn" @tap="doWxLogin">
            <text>确认登录</text>
          </view>
        </view>
      </view>

      <!-- 数据管理 -->
      <view class="settings-group">
        <view class="group-title">数据管理</view>
        <view class="settings-item" @tap="showCategoryManager">
          <text class="item-label">分类管理</text>
          <text class="item-arrow">›</text>
        </view>
        <view class="settings-item" @tap="cloudBackup">
          <text class="item-label">云端数据备份</text>
          <text class="item-arrow">›</text>
        </view>
        <view class="settings-item" @tap="exportData">
          <text class="item-label">数据恢复</text>
          <text class="item-arrow">›</text>
        </view>
        <view class="settings-item" @tap="clearLocalData">
          <text class="item-label">清空本地数据</text>
          <text class="item-arrow">›</text>
        </view>
      </view>

      <!-- 消息设置 -->
      <view class="settings-group">
        <view class="group-title">消息设置</view>
        <view class="settings-item">
          <text class="item-label">保修到期提醒</text>
          <switch
            class="item-switch"
            :checked="settings.warrantyReminder"
            @change="toggleWarrantyReminder"
            color="#007AFF"
          />
        </view>
        <view class="settings-item">
          <text class="item-label">资产动态通知</text>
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
          <text class="item-label">关于我们</text>
          <text class="item-arrow">›</text>
        </view>
        <view class="settings-item">
          <text class="item-label">当前版本</text>
          <text class="item-value">v1.0.0</text>
        </view>
      </view>

      <!-- 退出登录 -->
      <view class="logout-section" v-if="isLogin">
        <view class="logout-btn" @tap="logout">
          <text class="logout-text">退出登录</text>
        </view>
      </view>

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

    <!-- 分类管理弹窗 -->
    <view class="modal-mask" v-if="showCategoryModal" @tap="showCategoryModal = false">
      <view class="category-modal" @tap.stop>
        <view class="category-modal-header">
          <text class="category-modal-title">分类管理</text>
          <text class="category-modal-close" @tap="showCategoryModal = false">完成</text>
        </view>
        <scroll-view scroll-y class="category-list">
          <view
            class="category-item"
            v-for="(item, index) in categoryList"
            :key="item.id"
          >
            <text class="category-name">{{ item.name }}</text>
            <view class="category-actions">
              <text class="category-edit" @tap="editCategory(index)">编辑</text>
              <text class="category-delete" @tap="deleteCategory(index)">删除</text>
            </view>
          </view>
          <view class="category-empty" v-if="categoryList.length === 0">
            <text class="category-empty-text">暂无分类</text>
          </view>
        </scroll-view>
        <view class="category-add" @tap="addCategory">
          <text class="category-add-icon">+</text>
          <text class="category-add-text">添加分类</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getStatusBarHeight } from '@/utils/system.js'
import { get, post, put, del, BASE_URL } from '@/utils/request.js'

export default {
  data() {
    return {
      statusBarHeight: 0,
      isLogin: false,
      userInfo: { avatar: '', nickname: '' },
      settings: { warrantyReminder: true, assetNotification: false },
      showAboutModal: false,
      showLoginModal: false,
      showCategoryModal: false,
      loginForm: { avatar: '', nickname: '' },
      categoryList: []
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
    getAvatarUrl() {
      const avatar = this.userInfo.avatar
      if (!avatar) return '/static/default-avatar.png'
      return avatar.startsWith('http') ? avatar : BASE_URL + avatar
    },

    loadUserInfo() {
      try {
        const app = getApp()
        if (app && app.globalData) {
          this.isLogin = app.globalData.isLogin || false
        }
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
        if (settings) this.settings = { ...this.settings, ...settings }
      } catch (e) {}
    },

    saveSettings() {
      uni.setStorageSync('hw_settings', this.settings)
    },

    onChooseAvatar(e) {
      this.loginForm.avatar = e.detail.avatarUrl
    },

    async doWxLogin() {
      if (!this.loginForm.avatar) {
        uni.showToast({ title: '请选择头像', icon: 'none' })
        return
      }
      if (!this.loginForm.nickname) {
        uni.showToast({ title: '请设置昵称', icon: 'none' })
        return
      }
      this.showLoginModal = false
      uni.showLoading({ title: '登录中...', mask: true })

      try {
        // wx.login
        const loginRes = await new Promise((resolve, reject) => {
          uni.login({ provider: 'weixin', success: resolve, fail: reject })
        })

        // 后端登录
        const data = await post('/api/auth/wx-login', { code: loginRes.code })
        uni.setStorageSync('hw_token', data.token)

        // 上传头像
        let avatarUrl = ''
        if (this.loginForm.avatar) {
          const uploadRes = await new Promise((resolve, reject) => {
            uni.uploadFile({
              url: BASE_URL + '/api/upload/image',
              filePath: this.loginForm.avatar,
              name: 'file',
              header: { 'Authorization': 'Bearer ' + data.token },
              success: resolve,
              fail: reject
            })
          })
          const uploadData = JSON.parse(uploadRes.data)
          if (uploadData.code === 0) avatarUrl = uploadData.data.url
        }

        // 更新用户信息
        await put('/api/auth/profile', {
          nickname: this.loginForm.nickname.trim(),
          avatar: avatarUrl
        })

        // 保存本地
        const userInfo = { id: data.userInfo.id, nickname: this.loginForm.nickname.trim(), avatar: avatarUrl }
        uni.setStorageSync('hw_user_info', userInfo)

        const app = getApp()
        app.globalData.isLogin = true
        app.globalData.userInfo = userInfo
        this.isLogin = true
        this.userInfo = userInfo

        uni.hideLoading()
        uni.showToast({ title: '登录成功', icon: 'success' })
      } catch (e) {
        uni.hideLoading()
        console.error('登录失败:', e)
        uni.showToast({ title: '登录失败', icon: 'none' })
      }
    },

    cloudBackup() {
      uni.showToast({ title: '功能暂未开发', icon: 'none' })
    },

    exportData() {
      uni.showToast({ title: '功能暂未开发', icon: 'none' })
    },

    async clearLocalData() {
      const confirmed = await new Promise(resolve => {
        uni.showModal({
          title: '清空本地数据',
          content: '此操作将清空所有本地数据，且无法恢复。确认清空吗？',
          confirmText: '清空',
          confirmColor: '#FF3B30',
          success: (res) => { resolve(res.confirm) }
        })
      })
      if (confirmed) {
        uni.removeStorageSync('hw_goods')
        uni.removeStorageSync('hw_categories')
        uni.showToast({ title: '已清空', icon: 'success' })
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

    async showCategoryManager() {
      await this.loadCategories()
      this.showCategoryModal = true
    },

    async loadCategories() {
      try {
        this.categoryList = await get('/api/categories')
      } catch (e) {
        console.error('读取分类失败:', e)
      }
    },

    addCategory() {
      uni.showModal({
        title: '添加分类',
        editable: true,
        placeholderText: '请输入分类名称',
        success: async (res) => {
          if (res.confirm && res.content) {
            const name = res.content.trim()
            if (name) {
              try {
                await post('/api/categories', { name })
                await this.loadCategories()
                uni.showToast({ title: '添加成功', icon: 'success' })
              } catch (e) {
                console.error('添加分类失败:', e)
              }
            }
          }
        }
      })
    },

    editCategory(index) {
      const item = this.categoryList[index]
      uni.showModal({
        title: '编辑分类',
        editable: true,
        placeholderText: '请输入分类名称',
        content: item.name,
        success: async (res) => {
          if (res.confirm && res.content) {
            const name = res.content.trim()
            if (name) {
              try {
                await put('/api/categories/' + item.id, { name })
                await this.loadCategories()
                uni.showToast({ title: '修改成功', icon: 'success' })
              } catch (e) {
                console.error('修改分类失败:', e)
              }
            }
          }
        }
      })
    },

    async deleteCategory(index) {
      const item = this.categoryList[index]
      const confirmed = await new Promise(resolve => {
        uni.showModal({
          title: '删除分类',
          content: `确定删除"${item.name}"吗？`,
          confirmText: '删除',
          confirmColor: '#FF3B30',
          success: (res) => { resolve(res.confirm) }
        })
      })
      if (confirmed) {
        try {
          await del('/api/categories/' + item.id)
          await this.loadCategories()
          uni.showToast({ title: '已删除', icon: 'success' })
        } catch (e) {
          console.error('删除分类失败:', e)
        }
      }
    },

    async logout() {
      const confirmed = await new Promise(resolve => {
        uni.showModal({
          title: '退出登录',
          content: '确认退出吗？',
          confirmText: '退出',
          confirmColor: '#FF3B30',
          success: (res) => { resolve(res.confirm) }
        })
      })
      if (confirmed) {
        uni.removeStorageSync('hw_token')
        uni.removeStorageSync('hw_user_info')
        const app = getApp()
        app.globalData.isLogin = false
        app.globalData.userInfo = null
        this.isLogin = false
        this.userInfo = { avatar: '', nickname: '' }
        uni.showToast({ title: '已退出', icon: 'success' })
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

.nav-bar {
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-bottom: 1rpx solid rgba(0, 0, 0, 0.05);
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
  font-weight: 500;
  color: #1C1C1E;
}

.settings-scroll {
  height: calc(100vh - 200rpx);
}

.settings-group {
  background-color: #FFFFFF;
  margin: 20rpx 24rpx;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.group-title {
  font-size: 22rpx;
  color: #8E8E93;
  letter-spacing: 2rpx;
  padding: 28rpx 32rpx 12rpx;
}

.settings-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 32rpx;
  border-bottom: 1rpx solid rgba(0, 0, 0, 0.04);
  min-height: 88rpx;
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

.item-label {
  font-size: 30rpx;
  color: #1C1C1E;
}

.item-value {
  font-size: 28rpx;
  color: #8E8E93;
}

.item-arrow {
  font-size: 32rpx;
  color: #D1D1D6;
}

.item-switch {
  transform: scale(0.85);
}

/* 头像 */
.avatar {
  width: 96rpx;
  height: 96rpx;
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
  font-weight: 500;
  color: #1C1C1E;
}

/* 登录弹窗 */
.login-modal {
  width: 600rpx;
  background-color: #FFFFFF;
  border-radius: 28rpx;
  padding: 48rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.login-modal-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #1C1C1E;
  margin-bottom: 8rpx;
}

.login-modal-desc {
  font-size: 26rpx;
  color: #8E8E93;
  margin-bottom: 48rpx;
}

.avatar-btn-login {
  background: none;
  border: none;
  padding: 0;
  margin: 0;
}

.avatar-btn-login::after {
  border: none;
}

.avatar-login {
  width: 160rpx;
  height: 160rpx;
  border-radius: 50%;
  background-color: #F2F2F7;
}

.avatar-tip {
  font-size: 24rpx;
  color: #007AFF;
  margin-top: 12rpx;
  margin-bottom: 40rpx;
}

.nickname-row {
  width: 100%;
  display: flex;
  align-items: center;
  background-color: #F2F2F7;
  border-radius: 16rpx;
  padding: 0 24rpx;
  height: 88rpx;
  margin-bottom: 40rpx;
}

.nickname-label {
  font-size: 28rpx;
  color: #8E8E93;
  margin-right: 16rpx;
  flex-shrink: 0;
}

.nickname-input-login {
  flex: 1;
  height: 88rpx;
  font-size: 30rpx;
  color: #1C1C1E;
}

.login-confirm-btn {
  width: 100%;
  height: 88rpx;
  background-color: #007AFF;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-confirm-btn text {
  color: #FFFFFF;
  font-size: 32rpx;
  font-weight: 600;
}

/* 退出登录 */
.logout-section {
  margin-top: 48rpx;
  padding: 0 24rpx;
}

.logout-btn {
  background-color: #FFFFFF;
  border-radius: 16rpx;
  padding: 30rpx;
  text-align: center;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
  border: 1rpx solid rgba(255, 59, 48, 0.12);
}

.logout-btn:active {
  background-color: #FFF5F5;
}

.logout-text {
  font-size: 30rpx;
  color: #FF3B30;
}

/* 关于弹窗 */
.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.45);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-container {
  width: 600rpx;
  background-color: #FFFFFF;
  border-radius: 28rpx;
  padding: 56rpx 40rpx 40rpx;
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
  margin-bottom: 28rpx;
}

.app-icon {
  font-size: 52rpx;
  font-weight: 600;
  color: #FFFFFF;
}

.modal-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #1C1C1E;
  margin-bottom: 8rpx;
}

.modal-version {
  font-size: 24rpx;
  color: #8E8E93;
  margin-bottom: 28rpx;
}

.modal-desc {
  font-size: 28rpx;
  color: #636366;
  margin-bottom: 6rpx;
}

.modal-btn {
  width: 100%;
  background-color: #007AFF;
  border-radius: 14rpx;
  padding: 26rpx;
  text-align: center;
  margin-top: 36rpx;
}

.modal-btn:active {
  opacity: 0.85;
}

.modal-btn text {
  font-size: 30rpx;
  font-weight: 500;
  color: #FFFFFF;
}

.bottom-spacer {
  height: 40rpx;
}

/* 分类管理弹窗 */
.category-modal {
  width: 650rpx;
  max-height: 80vh;
  background-color: #FFFFFF;
  border-radius: 28rpx;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.category-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 32rpx;
  border-bottom: 1rpx solid rgba(0, 0, 0, 0.06);
}

.category-modal-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #1C1C1E;
}

.category-modal-close {
  font-size: 30rpx;
  color: #007AFF;
}

.category-list {
  max-height: 50vh;
  padding: 16rpx 0;
}

.category-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 32rpx;
  border-bottom: 1rpx solid rgba(0, 0, 0, 0.04);
}

.category-item:last-child {
  border-bottom: none;
}

.category-item:active {
  background-color: #F8F8FA;
}

.category-name {
  font-size: 30rpx;
  color: #1C1C1E;
  flex: 1;
}

.category-actions {
  display: flex;
  align-items: center;
  gap: 32rpx;
}

.category-edit {
  font-size: 28rpx;
  color: #007AFF;
}

.category-delete {
  font-size: 28rpx;
  color: #FF3B30;
}

.category-empty {
  padding: 80rpx 32rpx;
  text-align: center;
}

.category-empty-text {
  font-size: 28rpx;
  color: #8E8E93;
}

.category-add {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28rpx;
  border-top: 1rpx solid rgba(0, 0, 0, 0.06);
  background-color: #F8F8FA;
}

.category-add:active {
  background-color: #F0F0F5;
}

.category-add-icon {
  font-size: 36rpx;
  color: #007AFF;
  margin-right: 12rpx;
}

.category-add-text {
  font-size: 30rpx;
  color: #007AFF;
}
</style>
