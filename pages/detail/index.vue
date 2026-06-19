<template>
  <view class="container">
    <!-- 顶部导航栏 -->
    <view class="nav-bar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="nav-content">
        <view class="nav-back" @tap="goBack">
          <text class="back-icon">‹</text>
        </view>
        <text class="nav-title">{{ goods.name || '物品详情' }}</text>
        <view class="nav-right"></view>
      </view>
    </view>

    <!-- 内容区域 -->
    <view class="detail-content" v-if="loaded">
      <!-- 图片区域 -->
      <view class="image-section" v-if="goods.images && goods.images.length > 0">
        <swiper
          class="image-swiper"
          :indicator-dots="goods.images.length > 1"
          indicator-color="rgba(0, 0, 0, 0.15)"
          indicator-active-color="#007AFF"
          :autoplay="false"
          :circular="true"
        >
          <swiper-item v-for="(img, index) in goods.images" :key="index">
            <view class="image-frame" @tap="previewImage(index)">
              <image
                class="goods-image"
                :src="img"
                mode="aspectFill"
              />
            </view>
          </swiper-item>
        </swiper>
      </view>

      <!-- 基础信息 -->
      <view class="info-card">
        <view class="card-title">基础信息</view>
        <view class="info-row">
          <text class="info-label">所属分类</text>
          <text class="info-value">{{ goods.categoryName || '未分类' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">使用状态</text>
          <view class="status-tag" :style="{ backgroundColor: getStatusBg(goods.status) }">
            <text class="status-text" :style="{ color: getStatusColor(goods.status) }">
              {{ getStatusText(goods.status) }}
            </text>
          </view>
        </view>
      </view>

      <!-- 资产信息 -->
      <view class="info-card">
        <view class="card-title">资产信息</view>
        <view class="info-row">
          <text class="info-label">购入价格</text>
          <text class="info-value price" v-if="goods.price">¥{{ formatPrice(goods.price) }}</text>
          <text class="info-value" v-else>-</text>
        </view>
        <view class="info-row">
          <text class="info-label">购入时间</text>
          <text class="info-value">{{ goods.buyTime || '-' }}</text>
        </view>
        <view class="info-row" v-if="goods.price && goods.buyTime">
          <text class="info-label">使用天数</text>
          <text class="info-value highlight">{{ useDaysText }}</text>
        </view>
        <view class="info-row" v-if="goods.price && goods.buyTime">
          <text class="info-label">日均成本</text>
          <text class="info-value highlight">{{ dailyCostText }}</text>
        </view>
      </view>

      <!-- 时效信息 -->
      <view class="info-card">
        <view class="card-title">时效信息</view>
        <view class="info-row" v-if="goods.warrantyEnd">
          <text class="info-label">保修到期</text>
          <text class="info-value" :class="{ 'warning': isWarrantyExpiring }">
            {{ goods.warrantyEnd }}
          </text>
        </view>
        <view class="info-row" v-if="goods.warrantyEnd">
          <text class="info-label">保修状态</text>
          <view class="warranty-tag" :class="warrantyStatusClass">
            <text>{{ warrantyStatusText }}</text>
          </view>
        </view>
        <view class="info-row">
          <text class="info-label">添加时间</text>
          <text class="info-value">{{ formatDateTime(goods.createTime) }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">更新时间</text>
          <text class="info-value">{{ formatDateTime(goods.updateTime) }}</text>
        </view>
      </view>

      <!-- 备注 -->
      <view class="info-card" v-if="goods.remark">
        <view class="card-title">备注</view>
        <view class="remark-content">
          <text class="remark-text">{{ goods.remark }}</text>
        </view>
      </view>

      <!-- 底部间距 -->
      <view class="bottom-spacer"></view>
    </view>

    <!-- 加载中 -->
    <view class="loading-state" v-else>
      <text class="loading-text">加载中...</text>
    </view>

    <!-- 底部操作栏 -->
    <view class="action-bar">
      <view class="action-btn edit-btn" @tap="editGoods">
        <text>编辑</text>
      </view>
      <view class="action-btn delete-btn" @tap="deleteGoods">
        <text>删除</text>
      </view>
    </view>
  </view>
</template>

<script>
import { GOODS_STATUS, formatDate, formatDailyCost, formatUseDays } from '@/utils/common.js'
import { getStatusBarHeight } from '@/utils/system.js'
import { get, del, BASE_URL } from '@/utils/request.js'

export default {
  data() {
    return {
      statusBarHeight: 0,
      goodsId: '',
      goods: {},
      loaded: false
    }
  },
  computed: {
    isWarrantyExpiring() {
      if (!this.goods.warrantyEnd) return false
      const endDate = new Date(this.goods.warrantyEnd)
      const now = new Date()
      const diffDays = (endDate - now) / (1000 * 60 * 60 * 24)
      return diffDays > 0 && diffDays <= 30
    },
    warrantyStatusText() {
      if (!this.goods.warrantyEnd) return ''
      const endDate = new Date(this.goods.warrantyEnd)
      const now = new Date()
      const diffDays = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24))
      if (diffDays < 0) return '已过期'
      if (diffDays === 0) return '今天到期'
      if (diffDays <= 30) return diffDays + '天后到期'
      if (diffDays <= 365) return Math.floor(diffDays / 30) + '个月后到期'
      return Math.floor(diffDays / 365) + '年后到期'
    },
    warrantyStatusClass() {
      if (!this.goods.warrantyEnd) return ''
      const endDate = new Date(this.goods.warrantyEnd)
      const now = new Date()
      const diffDays = (endDate - now) / (1000 * 60 * 60 * 24)
      if (diffDays < 0) return 'expired'
      if (diffDays <= 30) return 'expiring'
      return 'valid'
    },
    // 日均成本
    dailyCostText() {
      return formatDailyCost(this.goods.price, this.goods.buyTime) || '-'
    },
    // 使用天数
    useDaysText() {
      return formatUseDays(this.goods.buyTime) || '-'
    }
  },
  onLoad(options) {
    this.statusBarHeight = getStatusBarHeight()
    if (options.id) {
      this.goodsId = options.id
      this.loadGoodsDetail()
    }
  },
  onShow() {
    // 检测日期变化，如果日期变了则强制刷新
    try {
      const app = getApp()
      if (app && app.globalData && app.globalData.dateChanged) {
        console.log('[Detail] 检测到日期变化，刷新数据')
        app.globalData.dateChanged = false
      }
    } catch (e) {
      // getApp 可能未就绪
    }
    if (this.goodsId) {
      this.loadGoodsDetail()
    }
  },
  methods: {
    async loadGoodsDetail() {
      try {
        const goods = await get('/api/goods/' + this.goodsId)
        // 处理图片URL
        const images = (goods.images || []).map(img =>
          img.startsWith('http') ? img : BASE_URL + img
        )
        // 日期只取年月日部分
        const formatDate = (dateStr) => {
          if (!dateStr) return ''
          return dateStr.substring(0, 10)
        }
        // 后端返回的是 snake_case，转成前端用的格式
        this.goods = {
          ...goods,
          price: Number(goods.price) || 0,
          images,
          categoryId: goods.category_id,
          categoryName: goods.category_name,
          buyTime: formatDate(goods.buy_time),
          warrantyEnd: formatDate(goods.warranty_end),
          createTime: goods.create_time,
          updateTime: goods.update_time
        }
        this.loaded = true
      } catch (e) {
        console.error('读取物品详情失败:', e)
        this.loaded = true
        uni.showToast({ title: '物品不存在', icon: 'none' })
        setTimeout(() => { uni.navigateBack() }, 1500)
      }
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
    formatPrice(price) {
      return parseFloat(price).toFixed(2)
    },
    formatDateTime(dateStr) {
      if (!dateStr) return '-'
      return formatDate(dateStr, 'YYYY-MM-DD HH:mm')
    },
    previewImage(index) {
      uni.previewImage({ current: index, urls: this.goods.images })
    },
    editGoods() {
      uni.navigateTo({ url: '/pages/add/index?id=' + this.goodsId })
    },
    async deleteGoods() {
      const confirmed = await new Promise(resolve => {
        uni.showModal({
          title: '确认删除',
          content: '删除后将无法恢复，确认删除该物品吗？',
          confirmText: '删除',
          confirmColor: '#FF3B30',
          success: (res) => { resolve(res.confirm) }
        })
      })
      if (confirmed) {
        try {
          await del('/api/goods/' + this.goodsId)
          uni.showToast({ title: '删除成功', icon: 'success' })
          setTimeout(() => { uni.navigateBack() }, 1500)
        } catch (e) {
          console.error('删除失败:', e)
          uni.showToast({ title: '删除失败', icon: 'none' })
        }
      }
    },
    goBack() {
      uni.navigateBack()
    }
  }
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background-color: #F2F2F7;
  position: relative;
}

/* 导航栏 */
.nav-bar {
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1rpx solid rgba(0, 0, 0, 0.05);
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
}

.nav-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 32rpx;
  height: 88rpx;
}

.nav-back {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-icon {
  font-size: 48rpx;
  color: #007AFF;
  font-weight: 300;
}

.nav-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #1C1C1E;
}

.nav-right {
  width: 60rpx;
}

/* 内容区域 */
.detail-content {
  padding-top: calc(112rpx + env(safe-area-inset-top));
  padding-bottom: 180rpx;
}

/* 加载状态 */
.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 400rpx;
  background-color: #F2F2F7;
}

.loading-text {
  font-size: 28rpx;
  color: #8E8E93;
}

/* 图片区域 */
.image-section {
  background-color: #FFFFFF;
  margin: 20rpx 24rpx;
  border-radius: 20rpx;
  padding: 24rpx;
}

.image-swiper {
  height: 480rpx;
  border-radius: 20rpx;
  overflow: hidden;
  background-color: #F8F8FA;
  box-shadow:
    inset 3rpx 3rpx 8rpx rgba(0, 0, 0, 0.04),
    inset -3rpx -3rpx 8rpx rgba(255, 255, 255, 0.6);
}

.image-frame {
  width: 100%;
  height: 480rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

.goods-image {
  width: 400rpx;
  height: 400rpx;
  border-radius: 20rpx;
  background-color: #FFFFFF;
  box-shadow:
    12rpx 12rpx 28rpx rgba(0, 0, 0, 0.1),
    -12rpx -12rpx 28rpx rgba(255, 255, 255, 0.95),
    inset 2rpx 2rpx 4rpx rgba(255, 255, 255, 0.6);
}

/* 信息卡片 */
.info-card {
  background-color: #FFFFFF;
  margin: 20rpx 24rpx;
  border-radius: 20rpx;
  padding: 24rpx 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.card-title {
  font-size: 24rpx;
  color: #8E8E93;
  text-transform: uppercase;
  margin-bottom: 16rpx;
  font-weight: 500;
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #F2F2F7;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  font-size: 28rpx;
  color: #8E8E93;
  flex-shrink: 0;
}

.info-value {
  font-size: 28rpx;
  color: #1C1C1E;
  text-align: right;
  flex: 1;
  margin-left: 24rpx;
}

.info-value.price {
  font-weight: 600;
}

.info-value.warning {
  color: #FF9500;
}

.info-value.highlight {
  color: #007AFF;
  font-weight: 600;
}

/* 状态标签 */
.status-tag {
  display: inline-flex;
  padding: 6rpx 20rpx;
  border-radius: 999rpx;
}

.status-text {
  font-size: 24rpx;
  font-weight: 500;
}

/* 保修状态标签 */
.warranty-tag {
  display: inline-flex;
  padding: 6rpx 20rpx;
  border-radius: 999rpx;
  font-size: 24rpx;
  font-weight: 500;
}

.warranty-tag.valid {
  background-color: rgba(52, 199, 89, 0.1);
  color: #34C759;
}

.warranty-tag.expiring {
  background-color: rgba(255, 149, 0, 0.1);
  color: #FF9500;
}

.warranty-tag.expired {
  background-color: rgba(255, 59, 48, 0.1);
  color: #FF3B30;
}

/* 备注 */
.remark-content {
  padding: 16rpx 0;
}

.remark-text {
  font-size: 28rpx;
  color: #3C3C43;
  line-height: 1.6;
  word-break: break-all;
}

/* 底部间距 */
.bottom-spacer {
  height: 40rpx;
}

/* 底部操作栏 */
.action-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #FFFFFF;
  padding: 24rpx 32rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  display: flex;
  gap: 24rpx;
  box-shadow: 0 -8rpx 24rpx rgba(0, 0, 0, 0.06);
  z-index: 100;
}

.action-btn {
  flex: 1;
  height: 88rpx;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-btn:active {
  opacity: 0.8;
  transform: scale(0.98);
}

.edit-btn {
  background-color: #007AFF;
  box-shadow:
    6rpx 6rpx 16rpx rgba(0, 122, 255, 0.2),
    -4rpx -4rpx 12rpx rgba(255, 255, 255, 0.5);
}

.edit-btn text {
  color: #FFFFFF;
  font-size: 30rpx;
  font-weight: 600;
}

.delete-btn {
  background-color: #FFFFFF;
  border: 2rpx solid #FF3B30;
  box-shadow:
    6rpx 6rpx 16rpx rgba(0, 0, 0, 0.06),
    -6rpx -6rpx 16rpx rgba(255, 255, 255, 0.8);
}

.delete-btn text {
  color: #FF3B30;
  font-size: 30rpx;
  font-weight: 600;
}
</style>
