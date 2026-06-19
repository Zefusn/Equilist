<template>
  <view class="container">
    <!-- 顶部导航栏 -->
    <view class="nav-bar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="nav-content">
        <text class="nav-title">资产列表</text>
      </view>
    </view>

    <!-- 搜索框 -->
    <view class="search-wrapper">
      <view class="search-box">
        <text class="search-icon">⌕</text>
        <input
          class="search-input"
          type="text"
          placeholder="搜索物品名称"
          placeholder-style="color: #C7C7CC"
          :value="keyword"
          @input="onSearchInput"
          @confirm="doSearch"
        />
        <text class="search-clear" v-if="keyword" @tap="clearSearch">×</text>
      </view>
    </view>

    <!-- 筛选标签 -->
    <view class="filter-wrapper">
      <scroll-view scroll-x class="filter-scroll">
        <view class="filter-list">
          <view
            class="filter-tag"
            :class="{ active: currentCategory === '' }"
            @tap="filterCategory('')"
          >
            <text>全部</text>
          </view>
          <view
            class="filter-tag"
            :class="{ active: currentCategory === item.id }"
            v-for="item in categoryList"
            :key="item.id"
            @tap="filterCategory(item.id)"
          >
            <text>{{ item.name }}</text>
          </view>
          <view class="filter-divider"></view>
          <view
            class="filter-tag"
            :class="{ active: currentStatus === '' }"
            @tap="filterStatus('')"
          >
            <text>全部状态</text>
          </view>
          <view
            class="filter-tag"
            :class="{ active: currentStatus === key }"
            v-for="(val, key) in statusMap"
            :key="key"
            @tap="filterStatus(key)"
          >
            <text>{{ val.text }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 物品列表 -->
    <view class="list-wrapper">
      <view v-if="filteredList.length > 0">
        <view
          class="cost-card"
          v-for="(item, index) in filteredList"
          :key="item.id"
          @tap="goToDetail(item.id)"
          @longpress="onLongPress(index)"
        >
          <!-- 顶部：图片 + 基本信息 -->
          <view class="cost-card-top">
            <image
              class="cost-card-img"
              :src="getFirstImage(item)"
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

      <!-- 空状态 -->
      <view class="empty-state" v-else>
        <text class="empty-icon">📦</text>
        <text class="empty-text">{{ keyword ? '未找到相关物品' : '暂无物品数据' }}</text>
        <view class="empty-btn" @tap="goToAdd" v-if="!keyword">
          <text>去添加</text>
        </view>
      </view>

      <!-- 加载更多 -->
      <view class="load-more" v-if="filteredList.length > 0 && hasMore">
        <text class="load-more-text">上拉加载更多</text>
      </view>
      <view class="load-more" v-else-if="filteredList.length > 0">
        <text class="load-more-text">— 已经到底了 —</text>
      </view>
    </view>
  </view>
</template>

<script>
import { GOODS_STATUS, formatDailyCost, calcUseDays } from '@/utils/common.js'
import { getStatusBarHeight } from '@/utils/system.js'
import { get, put, BASE_URL } from '@/utils/request.js'

export default {
  data() {
    return {
      statusBarHeight: 0,
      keyword: '',
      currentCategory: '',
      currentStatus: '',
      categoryList: [],
      goodsList: [],
      filteredList: [],
      hasMore: false,
      page: 1,
      pageSize: 20,
      statusMap: GOODS_STATUS
    }
  },
  onLoad() {
    this.statusBarHeight = getStatusBarHeight()
    this.loadData()
  },
  onShow() {
    // 检测日期变化，如果日期变了则强制刷新
    try {
      const app = getApp()
      if (app && app.globalData && app.globalData.dateChanged) {
        console.log('[List] 检测到日期变化，刷新数据')
        app.globalData.dateChanged = false
      }
    } catch (e) {
      // getApp 可能未就绪
    }
    this.loadData()
  },
  onPullDownRefresh() {
    this.page = 1
    this.loadData()
    setTimeout(() => { uni.stopPullDownRefresh() }, 1000)
  },
  onReachBottom() {
    if (this.hasMore) {
      this.page++
      this.loadMore()
    }
  },
  methods: {
    loadData() {
      this.loadCategories()
      this.loadGoods()
    },

    async loadCategories() {
      try {
        this.categoryList = await get('/api/categories')
      } catch (e) {
        console.error('读取分类失败:', e)
      }
    },

    async loadGoods() {
      try {
        const params = { page: this.page, pageSize: this.pageSize }
        if (this.keyword) params.keyword = this.keyword
        if (this.currentCategory !== '') params.categoryId = this.currentCategory
        if (this.currentStatus !== '') params.status = this.currentStatus

        const data = await get('/api/goods/list', params)
        const list = (data.list || []).map(item => {
          const days = calcUseDays(item.buy_time)
          const price = Number(item.price) || 0
          const percent = days > 0 && price > 0 ? Math.min(Math.round((days / 365) * 100), 100) : 0
          const dailyCostStr = formatDailyCost(item.price, item.buy_time)
          return {
            ...item,
            price,
            categoryId: item.category_id,
            buyTime: item.buy_time,
            createTime: item.create_time,
            dailyCost: dailyCostStr ? dailyCostStr.replace('/天', '') : '',
            useDays: days || 0,
            costPercent: percent
          }
        })

        if (this.page === 1) {
          this.filteredList = list
        } else {
          this.filteredList = [...this.filteredList, ...list]
        }
        this.hasMore = data.list && data.list.length >= this.pageSize
      } catch (e) {
        console.error('读取物品失败:', e)
      }
    },

    loadMore() {
      this.loadGoods()
    },

    onSearchInput(e) {
      this.keyword = e.detail.value
    },

    doSearch() {
      this.page = 1
      this.loadGoods()
    },

    clearSearch() {
      this.keyword = ''
      this.page = 1
      this.loadGoods()
    },

    filterCategory(id) {
      this.currentCategory = id
      this.page = 1
      this.loadGoods()
    },

    filterStatus(status) {
      this.currentStatus = status
      this.page = 1
      this.loadGoods()
    },

    getFirstImage(item) {
      if (item.images && item.images.length > 0) {
        const img = item.images[0]
        return img.startsWith('http') ? img : BASE_URL + img
      }
      return '/static/default.png'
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
      return parseFloat(price || 0).toFixed(2)
    },

    goToDetail(id) {
      uni.navigateTo({ url: '/pages/detail/index?id=' + id })
    },

    goToAdd() {
      uni.navigateTo({ url: '/pages/add/index' })
    },

    onLongPress(index) {
      uni.showActionSheet({
        itemList: ['置顶', '上移', '下移', '移至末尾'],
        success: (res) => {
          switch (res.tapIndex) {
            case 0: // 置顶
              this.moveItem(index, 0)
              break
            case 1: // 上移
              if (index > 0) this.moveItem(index, index - 1)
              break
            case 2: // 下移
              if (index < this.filteredList.length - 1) this.moveItem(index, index + 1)
              break
            case 3: // 移至末尾
              this.moveItem(index, this.filteredList.length - 1)
              break
          }
        }
      })
    },

    moveItem(fromIndex, toIndex) {
      const item = this.filteredList.splice(fromIndex, 1)[0]
      this.filteredList.splice(toIndex, 0, item)
      this.saveSortOrder()
    },

    async saveSortOrder() {
      try {
        const ids = this.filteredList.map(item => item.id)
        await put('/api/goods/sort', { ids })
        uni.showToast({ title: '排序已保存', icon: 'success' })
      } catch (e) {
        console.error('保存排序失败:', e)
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
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(242, 242, 247, 0.95) 100%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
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

/* 搜索框 */
.search-wrapper {
  padding: 16rpx 24rpx;
  position: sticky;
  top: 100rpx;
  z-index: 99;
  background: rgba(242, 242, 247, 0.95);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}

.search-box {
  display: flex;
  align-items: center;
  background-color: rgba(142, 142, 147, 0.12);
  border-radius: 16rpx;
  padding: 0 24rpx;
  height: 72rpx;
}

.search-icon {
  font-size: 36rpx;
  color: #8E8E93;
  margin-right: 12rpx;
}

.search-input {
  flex: 1;
  height: 72rpx;
  font-size: 28rpx;
  color: #1C1C1E;
}

.search-clear {
  font-size: 36rpx;
  color: #8E8E93;
  padding: 0 8rpx;
}

/* 筛选标签 */
.filter-wrapper {
  padding: 0 24rpx 16rpx;
  background: rgba(242, 242, 247, 0.95);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}

.filter-scroll {
  white-space: nowrap;
}

.filter-list {
  display: inline-flex;
  align-items: center;
  gap: 16rpx;
  padding: 8rpx 0;
}

.filter-tag {
  display: inline-flex;
  align-items: center;
  padding: 12rpx 24rpx;
  background-color: #FFFFFF;
  border-radius: 999rpx;
  font-size: 24rpx;
  color: #3C3C43;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.filter-tag.active {
  background-color: #007AFF;
  color: #FFFFFF;
}

.filter-divider {
  width: 2rpx;
  height: 24rpx;
  background-color: #E5E5EA;
  margin: 0 8rpx;
}

/* 列表 */
.list-wrapper {
  padding: 16rpx 24rpx;
  height: calc(100vh - 300rpx);
}

/* 卡片 */
.cost-card {
  border-radius: 20rpx;
  margin-bottom: 20rpx;
  overflow: hidden;
  background-color: #FFFFFF;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.cost-card:active {
  opacity: 0.95;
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
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120rpx 40rpx;
}

.empty-icon {
  font-size: 100rpx;
  margin-bottom: 24rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #8E8E93;
  margin-bottom: 32rpx;
}

.empty-btn {
  background-color: #007AFF;
  border-radius: 999rpx;
  padding: 16rpx 48rpx;
}

.empty-btn text {
  color: #FFFFFF;
  font-size: 28rpx;
  font-weight: 500;
}

/* 加载更多 */
.load-more {
  text-align: center;
  padding: 32rpx 0;
}

.load-more-text {
  font-size: 24rpx;
  color: #8E8E93;
}
</style>
