<template>
  <view class="container">
    <!-- 顶部标题栏 -->
    <view class="header" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="header-content">
        <text class="page-title">衡物</text>
      </view>
    </view>

    <!-- 数据统计卡片 -->
    <view class="stats-grid">
      <view class="stat-card" v-for="(item, index) in statsData" :key="index">
        <text class="stat-value">{{ item.value }}</text>
        <text class="stat-label">{{ item.label }}</text>
      </view>
    </view>

    <!-- 新增物品按钮 -->
    <view class="add-btn-wrapper">
      <view class="add-btn" @tap="goToAdd">
        <text class="add-icon">+</text>
        <text class="add-text">新增物品</text>
      </view>
    </view>

    <!-- 最近资产列表 -->
    <view class="recent-section">
      <view class="section-header">
        <text class="section-title">最近资产</text>
        <text class="section-more" @tap="goToList">查看全部</text>
      </view>

      <view v-if="recentList.length > 0">
        <view
          class="cost-card"
          v-for="item in recentList"
          :key="item.id"
          @tap="goToDetail(item.id)"
        >
          <!-- 顶部：图片 + 基本信息 -->
          <view class="cost-card-top">
            <image
              class="cost-card-img"
              :src="item.img || '/static/default.png'"
              mode="aspectFill"
            />
            <view class="cost-card-info">
              <text class="cost-card-name">{{ item.name }}</text>
              <view class="cost-card-status">
                <view class="status-dot" :style="{ backgroundColor: getStatusColor(item.status) }"></view>
                <text class="status-text">{{ getStatusText(item.status) }}</text>
              </view>
            </view>
            <view class="cost-card-price">
              <text class="price-value">¥{{ formatPrice(item.price) }}</text>
              <text class="price-label">购入价</text>
            </view>
          </view>

          <!-- 日均成本区域 -->
          <view class="cost-card-bottom">
            <view class="cost-row">
              <text class="cost-daily" v-if="item.dailyCost">日均 {{ item.dailyCost }}</text>
              <text class="cost-daily" v-else>暂无价格</text>
              <view class="cost-right">
                <text class="cost-days">{{ item.useDays }}</text>
                <text class="cost-days-unit">天</text>
              </view>
            </view>
            <view class="cost-bar-bg" v-if="item.costPercent > 0">
              <view class="cost-bar-fill" :style="{ width: item.costPercent + '%' }"></view>
            </view>
          </view>
        </view>
      </view>

      <view class="empty-recent" v-else>
        <text class="empty-text">暂无物品，点击上方按钮添加</text>
      </view>
    </view>
  </view>
</template>

<script>
import { GOODS_STATUS, formatDailyCost, calcUseDays } from '@/utils/common.js'
import { getStatusBarHeight } from '@/utils/system.js'

export default {
  data() {
    return {
      statusBarHeight: 0,
      statsData: [
        { label: '总资产', value: '¥0.00' },
        { label: '物品总数', value: '0' },
        { label: '在用物品', value: '0' },
        { label: '闲置物品', value: '0' }
      ],
      recentList: []
    }
  },
  onLoad() {
    this.statusBarHeight = getStatusBarHeight()
    this.loadData()
  },
  onShow() {
    this.loadData()
  },
  methods: {
    loadData() {
      this.loadLocalData()
    },

    loadLocalData() {
      try {
        const goodsList = uni.getStorageSync('hw_goods') || []
        this.updateStats(goodsList)
        this.updateRecentList(goodsList)
      } catch (e) {
        console.error('读取本地数据失败:', e)
      }
    },

    updateStats(list) {
      const totalAmount = list.reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0)
      const totalCount = list.length
      const inUseCount = list.filter(item => item.status === 1).length
      const idleCount = list.filter(item => item.status === 2).length

      this.statsData = [
        { label: '总资产', value: '¥' + totalAmount.toFixed(2) },
        { label: '物品总数', value: String(totalCount) },
        { label: '在用物品', value: String(inUseCount) },
        { label: '闲置物品', value: String(idleCount) }
      ]
    },

    updateRecentList(list) {
      try {
        const sorted = [...list].sort((a, b) => {
          return new Date(b.createTime || 0) - new Date(a.createTime || 0)
        })
        this.recentList = sorted.slice(0, 10).map(item => {
          const days = calcUseDays(item.buyTime)
          const price = parseFloat(item.price) || 0
          const percent = days > 0 && price > 0 ? Math.min(Math.round((days / 365) * 100), 100) : 0
          const dailyCostStr = formatDailyCost(item.price, item.buyTime)
          return {
            id: item.id || '',
            name: item.name || '未命名',
            status: item.status || 1,
            price: item.price || 0,
            buyTime: item.buyTime || '',
            img: item.images && item.images.length > 0 ? item.images[0] : '',
            dailyCost: dailyCostStr ? dailyCostStr.replace('/天', '') : '',
            useDays: days || 0,
            costPercent: percent
          }
        })
      } catch (e) {
        console.error('更新最近列表失败:', e)
        this.recentList = []
      }
    },

    formatPrice(price) {
      return parseFloat(price || 0).toFixed(2)
    },

    getStatusText(status) {
      return GOODS_STATUS[status]?.text || '未知'
    },

    getStatusColor(status) {
      return GOODS_STATUS[status]?.color || '#8E8E93'
    },

    getStatusBg(status) {
      return GOODS_STATUS[status]?.bgColor || 'rgba(142, 142, 147, 0.1)'
    },

    goToAdd() {
      uni.navigateTo({ url: '/pages/add/index' })
    },

    goToList() {
      uni.switchTab({ url: '/pages/list/index' })
    },

    goToDetail(id) {
      uni.navigateTo({ url: '/pages/detail/index?id=' + id })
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

/* 顶部标题栏 */
.header {
  background: linear-gradient(180deg, #FFFFFF 0%, #F2F2F7 100%);
  padding-bottom: 40rpx;
}

.header-content {
  padding: 40rpx 32rpx 0;
}

.page-title {
  font-size: 48rpx;
  font-weight: 700;
  color: #1C1C1E;
  letter-spacing: 2rpx;
}

/* 数据统计卡片 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20rpx;
  padding: 0 24rpx;
  margin-top: 20rpx;
}

.stat-card {
  background-color: #FFFFFF;
  border-radius: 20rpx;
  padding: 32rpx;
  display: flex;
  flex-direction: column;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.stat-value {
  font-size: 44rpx;
  font-weight: 700;
  color: #1C1C1E;
  margin-bottom: 8rpx;
}

.stat-label {
  font-size: 24rpx;
  color: #8E8E93;
}

/* 新增物品按钮 */
.add-btn-wrapper {
  padding: 32rpx 24rpx;
}

.add-btn {
  background-color: #007AFF;
  border-radius: 999rpx;
  height: 96rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(0, 122, 255, 0.3);
}

.add-btn:active {
  opacity: 0.8;
  transform: scale(0.98);
}

.add-icon {
  font-size: 40rpx;
  color: #FFFFFF;
  margin-right: 12rpx;
  font-weight: 300;
}

.add-text {
  font-size: 32rpx;
  font-weight: 600;
  color: #FFFFFF;
}

/* 最近资产区域 */
.recent-section {
  padding: 0 24rpx;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #1C1C1E;
}

.section-more {
  font-size: 26rpx;
  color: #007AFF;
}

/* 日均成本卡片 */
.cost-card {
  background-color: #FFFFFF;
  border-radius: 20rpx;
  margin-bottom: 20rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.cost-card:active {
  opacity: 0.9;
  transform: scale(0.99);
}

.cost-card-top {
  display: flex;
  align-items: center;
  padding: 24rpx;
}

.cost-card-img {
  width: 100rpx;
  height: 100rpx;
  border-radius: 16rpx;
  background-color: #F2F2F7;
  flex-shrink: 0;
}

.cost-card-info {
  flex: 1;
  margin: 0 20rpx;
  min-width: 0;
}

.cost-card-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #1C1C1E;
  display: block;
  margin-bottom: 8rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cost-card-status {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.status-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
}

.status-text {
  font-size: 24rpx;
  color: #8E8E93;
}

.cost-card-price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
}

.price-value {
  font-size: 32rpx;
  font-weight: 700;
  color: #1C1C1E;
}

.price-label {
  font-size: 20rpx;
  color: #8E8E93;
  margin-top: 4rpx;
}

/* 日均成本底部区域 */
.cost-card-bottom {
  background: linear-gradient(135deg, #007AFF 0%, #5856D6 100%);
  padding: 20rpx 24rpx 24rpx;
}

.cost-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.cost-right {
  display: flex;
  align-items: baseline;
  gap: 4rpx;
}

.cost-days {
  font-size: 52rpx;
  font-weight: 700;
  color: #FFFFFF;
  line-height: 1;
}

.cost-days-unit {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.8);
}

.cost-daily {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.85);
  font-weight: 500;
  padding-bottom: 8rpx;
}

.cost-bar-bg {
  height: 8rpx;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 999rpx;
  overflow: hidden;
}

.cost-bar-fill {
  height: 100%;
  background-color: rgba(255, 255, 255, 0.8);
  border-radius: 999rpx;
  transition: width 0.5s ease;
}

/* 空状态 */
.empty-recent {
  background-color: #FFFFFF;
  border-radius: 20rpx;
  padding: 80rpx 40rpx;
  text-align: center;
}

.empty-text {
  font-size: 26rpx;
  color: #8E8E93;
}
</style>
