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
          <!-- 分类筛选 -->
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

          <!-- 状态筛选 -->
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
          class="list-item"
          v-for="item in filteredList"
          :key="item.id"
          @tap="goToDetail(item.id)"
          @touchstart="onTouchStart($event, item.id)"
          @touchmove="onTouchMove($event, item.id)"
          @touchend="onTouchEnd($event, item.id)"
        >
          <view class="item-main" :style="{ transform: `translateX(${getSlideX(item.id)}px)` }">
            <image
              class="item-img"
              :src="getFirstImage(item)"
              mode="aspectFill"
            />
            <view class="item-info">
              <text class="item-name">{{ item.name }}</text>
              <view class="item-meta">
                <view class="item-status" :style="{ backgroundColor: getStatusBg(item.status) }">
                  <text class="item-status-text" :style="{ color: getStatusColor(item.status) }">
                    {{ getStatusText(item.status) }}
                  </text>
                </view>
                <text class="item-daily-cost" v-if="item.dailyCost">{{ item.dailyCost }}</text>
              </view>
            </view>
            <view class="item-right">
              <text class="item-price" v-if="item.price">¥{{ formatPrice(item.price) }}</text>
              <text class="item-arrow">›</text>
            </view>
          </view>
          <view class="item-actions" :style="{ opacity: slideId === item.id ? 1 : 0 }">
            <view class="action-btn edit" @tap.stop="editItem(item.id)">
              <text>编辑</text>
            </view>
            <view class="action-btn delete" @tap.stop="deleteItem(item.id)">
              <text>删除</text>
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
import { GOODS_STATUS, formatDailyCost } from '@/utils/common.js'
import { getStatusBarHeight } from '@/utils/system.js'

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
      statusMap: GOODS_STATUS,
      // 滑动相关
      slideId: null,
      startX: 0,
      moveX: 0
    }
  },
  onLoad() {
    this.statusBarHeight = getStatusBarHeight()
    this.loadData()
  },
  onShow() {
    this.loadData()
  },
  onPullDownRefresh() {
    this.page = 1
    this.loadData()
    setTimeout(() => {
      uni.stopPullDownRefresh()
    }, 1000)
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

    loadCategories() {
      try {
        this.categoryList = uni.getStorageSync('hw_categories') || []
      } catch (e) {
        console.error('读取分类失败:', e)
      }
    },

    loadGoods() {
      try {
        this.goodsList = uni.getStorageSync('hw_goods') || []
        this.filterGoods()
      } catch (e) {
        console.error('读取物品失败:', e)
      }
    },

    loadMore() {
      // 模拟加载更多
      setTimeout(() => {
        this.filterGoods()
      }, 500)
    },

    filterGoods() {
      let list = [...this.goodsList]

      // 关键词搜索
      if (this.keyword) {
        const kw = this.keyword.toLowerCase()
        list = list.filter(item => {
          return item.name.toLowerCase().includes(kw) ||
                 (item.remark && item.remark.toLowerCase().includes(kw))
        })
      }

      // 分类筛选
      if (this.currentCategory !== '') {
        list = list.filter(item => item.categoryId == this.currentCategory)
      }

      // 状态筛选
      if (this.currentStatus !== '') {
        list = list.filter(item => item.status == this.currentStatus)
      }

      // 按创建时间倒序
      list.sort((a, b) => new Date(b.createTime) - new Date(a.createTime))

      // 添加日均成本
      list = list.map(item => ({
        ...item,
        dailyCost: formatDailyCost(item.price, item.buyTime)
      }))

      // 分页
      const start = 0
      const end = this.page * this.pageSize
      this.filteredList = list.slice(start, end)
      this.hasMore = end < list.length
    },

    onSearchInput(e) {
      this.keyword = e.detail.value
      this.page = 1
      this.filterGoods()
    },

    doSearch() {
      this.page = 1
      this.filterGoods()
    },

    clearSearch() {
      this.keyword = ''
      this.page = 1
      this.filterGoods()
    },

    filterCategory(id) {
      this.currentCategory = id
      this.page = 1
      this.filterGoods()
    },

    filterStatus(status) {
      this.currentStatus = status
      this.page = 1
      this.filterGoods()
    },

    getFirstImage(item) {
      if (item.images && item.images.length > 0) {
        return item.images[0]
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
      return parseFloat(price).toFixed(2)
    },

    // 滑动相关方法
    onTouchStart(e, id) {
      this.startX = e.touches[0].clientX
      this.moveX = 0
    },

    onTouchMove(e, id) {
      const currentX = e.touches[0].clientX
      this.moveX = currentX - this.startX

      // 只允许左滑
      if (this.moveX < 0) {
        this.slideId = id
      }
    },

    onTouchEnd(e, id) {
      if (this.moveX > -50) {
        // 滑动距离不够，恢复
        this.slideId = null
      }
    },

    getSlideX(id) {
      if (this.slideId === id) {
        return Math.max(this.moveX, -160)
      }
      return 0
    },

    editItem(id) {
      this.slideId = null
      uni.navigateTo({
        url: `/pages/add/index?id=${id}`
      })
    },

    async deleteItem(id) {
      this.slideId = null
      const confirmed = await new Promise(resolve => {
        uni.showModal({
          title: '确认删除',
          content: '删除后将无法恢复，确认删除该物品吗？',
          confirmText: '删除',
          confirmColor: '#FF3B30',
          success: (res) => {
            resolve(res.confirm)
          }
        })
      })

      if (confirmed) {
        try {
          const index = this.goodsList.findIndex(item => item.id === id)
          if (index > -1) {
            this.goodsList.splice(index, 1)
            uni.setStorageSync('hw_goods', this.goodsList)
            this.filterGoods()
            uni.showToast({
              title: '删除成功',
              icon: 'success'
            })
          }
        } catch (e) {
          console.error('删除失败:', e)
          uni.showToast({
            title: '删除失败',
            icon: 'none'
          })
        }
      }
    },

    goToDetail(id) {
      uni.navigateTo({
        url: `/pages/detail/index?id=${id}`
      })
    },

    goToAdd() {
      uni.navigateTo({
        url: '/pages/add/index'
      })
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
}

.list-item {
  position: relative;
  margin-bottom: 16rpx;
  border-radius: 20rpx;
  overflow: hidden;
  background-color: #FFFFFF;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.item-main {
  display: flex;
  align-items: center;
  padding: 24rpx;
  background-color: #FFFFFF;
  transition: transform 0.2s ease;
  position: relative;
  z-index: 2;
}

.item-main:active {
  background-color: #F8F8FA;
}

.item-img {
  width: 120rpx;
  height: 120rpx;
  border-radius: 16rpx;
  background-color: #F2F2F7;
  flex-shrink: 0;
}

.item-info {
  flex: 1;
  margin: 0 20rpx;
  min-width: 0;
}

.item-name {
  font-size: 30rpx;
  font-weight: 500;
  color: #1C1C1E;
  display: block;
  margin-bottom: 8rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-meta {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.item-status {
  display: inline-block;
  padding: 4rpx 16rpx;
  border-radius: 999rpx;
}

.item-status-text {
  font-size: 22rpx;
  font-weight: 500;
}

.item-daily-cost {
  font-size: 22rpx;
  color: #FF9500;
  font-weight: 500;
}

.item-right {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.item-price {
  font-size: 30rpx;
  font-weight: 600;
  color: #1C1C1E;
  margin-right: 12rpx;
}

.item-arrow {
  font-size: 36rpx;
  color: #C7C7CC;
}

/* 滑动操作按钮 */
.item-actions {
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  display: flex;
  z-index: 1;
  transition: opacity 0.2s ease;
}

.action-btn {
  width: 160rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  font-weight: 500;
  color: #FFFFFF;
}

.action-btn.edit {
  background-color: #007AFF;
}

.action-btn.delete {
  background-color: #FF3B30;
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
