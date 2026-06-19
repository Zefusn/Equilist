<template>
  <view class="container">
    <!-- 顶部导航栏 -->
    <view class="nav-bar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="nav-content">
        <text class="nav-title">数据统计</text>
      </view>
    </view>

    <scroll-view scroll-y class="stats-scroll">
      <!-- 总览卡片 -->
      <view class="overview-card">
        <view class="overview-item">
          <text class="overview-value">¥{{ totalAmount }}</text>
          <text class="overview-label">资产总值</text>
        </view>
        <view class="overview-divider"></view>
        <view class="overview-item">
          <text class="overview-value">{{ totalCount }}</text>
          <text class="overview-label">物品总数</text>
        </view>
      </view>

      <!-- 闲置资产统计 -->
      <view class="stats-card">
        <view class="card-header">
          <text class="card-title">闲置资产</text>
        </view>
        <view class="idle-stats">
          <view class="idle-item">
            <text class="idle-value">{{ idleCount }}</text>
            <text class="idle-label">闲置数量</text>
          </view>
          <view class="idle-item">
            <text class="idle-value">¥{{ idleAmount }}</text>
            <text class="idle-label">闲置总值</text>
          </view>
          <view class="idle-item">
            <text class="idle-value">{{ idleRatio }}%</text>
            <text class="idle-label">闲置占比</text>
          </view>
        </view>
        <!-- 闲置进度条 -->
        <view class="idle-bar-wrapper">
          <view class="idle-bar">
            <view class="idle-bar-fill" :style="{ width: idleRatio + '%' }"></view>
          </view>
          <view class="idle-bar-labels">
            <text class="bar-label">在用 {{ inUseCount }}</text>
            <text class="bar-label">闲置 {{ idleCount }}</text>
          </view>
        </view>
      </view>

      <!-- 日均成本统计 -->
      <view class="stats-card">
        <view class="card-header">
          <text class="card-title">日均成本分析</text>
          <text class="card-subtitle">使用越久越划算</text>
        </view>
        <view class="cost-overview">
          <view class="cost-avg">
            <text class="cost-avg-label">综合日均</text>
            <text class="cost-avg-value">{{ avgDailyCost }}</text>
          </view>
          <view class="cost-avg">
            <text class="cost-avg-label">闲置日均</text>
            <text class="cost-avg-value" :class="{ 'cost-warn': idleDailyCost > 0 }">{{ idleDailyCostText }}</text>
          </view>
        </view>
        <!-- 日均成本排行 -->
        <view class="cost-rank" v-if="costRankList.length > 0">
          <view class="rank-title">日均成本最高 TOP5</view>
          <view class="rank-item" v-for="(item, index) in costRankList" :key="index">
            <view class="rank-index" :class="'rank-' + (index + 1)">{{ index + 1 }}</view>
            <view class="rank-info">
              <text class="rank-name">{{ item.name }}</text>
              <text class="rank-days">{{ item.daysText }}</text>
            </view>
            <text class="rank-cost">{{ item.dailyCostText }}</text>
          </view>
        </view>
      </view>

      <!-- 品类占比饼图 -->
      <view class="stats-card">
        <view class="card-header">
          <text class="card-title">资产品类占比</text>
        </view>
        <view class="chart-wrapper" v-if="categoryData.length > 0">
          <canvas canvas-id="pieChart" id="pieChart" class="pie-chart offscreen" />
          <image v-if="pieChartImg" class="pie-chart-img" :src="pieChartImg" mode="aspectFit" />
          <view class="legend-list">
            <view class="legend-item" v-for="(item, index) in categoryData" :key="index">
              <view class="legend-dot" :style="{ backgroundColor: chartColors[index % chartColors.length] }"></view>
              <text class="legend-name">{{ item.name }}</text>
              <text class="legend-value">{{ item.count }}件</text>
              <text class="legend-percent">{{ item.percent }}%</text>
            </view>
          </view>
        </view>
        <view class="empty-chart" v-else>
          <text class="empty-text">暂无分类数据</text>
        </view>
      </view>

      <!-- 状态分布 -->
      <view class="stats-card">
        <view class="card-header">
          <text class="card-title">状态分布</text>
        </view>
        <view class="status-distribution">
          <view
            class="status-bar-item"
            v-for="(val, key) in statusMap"
            :key="key"
          >
            <view class="status-bar-header">
              <view class="status-dot" :style="{ backgroundColor: val.color }"></view>
              <text class="status-bar-name">{{ val.text }}</text>
              <text class="status-bar-count">{{ getStatusCount(key) }}件</text>
            </view>
            <view class="status-bar">
              <view
                class="status-bar-fill"
                :style="{
                  width: getStatusPercent(key) + '%',
                  backgroundColor: val.color
                }"
              ></view>
            </view>
          </view>
        </view>
      </view>

      <!-- 底部间距 -->
      <view class="bottom-spacer"></view>
    </scroll-view>
  </view>
</template>

<script>
import { GOODS_STATUS, calcDailyCost, calcUseDays, formatUseDays } from '@/utils/common.js'
import { getStatusBarHeight } from '@/utils/system.js'
import { get } from '@/utils/request.js'

export default {
  data() {
    return {
      statusBarHeight: 0,
      goodsList: [],
      statusMap: GOODS_STATUS,
      chartColors: ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE', '#5856D6', '#FF2D55', '#00C7BE', '#FFD60A'],
      // 统计数据
      totalAmount: '0.00',
      totalCount: 0,
      idleCount: 0,
      idleAmount: '0.00',
      idleRatio: 0,
      inUseCount: 0,
      categoryData: [],
      pieChartImg: '',
      // 日均成本数据
      avgDailyCost: '¥0.00',
      idleDailyCost: 0,
      idleDailyCostText: '¥0.00',
      costRankList: []
    }
  },
  onLoad() {
    this.statusBarHeight = getStatusBarHeight()
  },
  onShow() {
    // 检测日期变化，如果日期变了则强制刷新
    try {
      const app = getApp()
      if (app && app.globalData && app.globalData.dateChanged) {
        console.log('[Statistics] 检测到日期变化，刷新数据')
        app.globalData.dateChanged = false
      }
    } catch (e) {
      // getApp 可能未就绪
    }
    this.loadData()
  },
  methods: {

    async loadData() {
      const token = uni.getStorageSync('hw_token')
      if (!token) return
      try {
        // 获取所有物品（用于统计分析）
        const data = await get('/api/goods/list', { page: 1, pageSize: 9999 })
        this.goodsList = (data.list || []).map(item => ({
          ...item,
          price: Number(item.price) || 0,
          categoryId: item.category_id,
          categoryName: item.category_name,
          buyTime: item.buy_time,
          createTime: item.create_time
        }))
        this.calcOverview()
        this.calcDailyCostData()
        this.calcCategoryData()
        this.drawPieChart()
      } catch (e) {
        console.error('读取数据失败:', e)
      }
    },

    // 计算总览数据
    calcOverview() {
      this.totalCount = this.goodsList.length
      const total = this.goodsList.reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0)
      this.totalAmount = total.toFixed(2)

      this.idleCount = this.goodsList.filter(item => item.status === 2).length
      this.inUseCount = this.goodsList.filter(item => item.status === 1).length
      const idleTotal = this.goodsList
        .filter(item => item.status === 2)
        .reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0)
      this.idleAmount = idleTotal.toFixed(2)
      this.idleRatio = this.totalCount > 0 ? Math.round((this.idleCount / this.totalCount) * 100) : 0
    },

    // 计算日均成本数据
    calcDailyCostData() {
      const itemsWithCost = this.goodsList.filter(item => item.price && item.buyTime)

      // 综合日均 = 所有物品日均成本的总和（一天的总成本）
      let totalDailyCost = 0
      // 闲置日均 = 闲置物品的日均成本总和（每天浪费的钱）
      let idleDailyCost = 0

      itemsWithCost.forEach(item => {
        const dailyCost = calcDailyCost(item.price, item.buyTime)
        if (dailyCost !== null) {
          totalDailyCost += dailyCost
          // status === 2 表示闲置
          if (item.status === 2) {
            idleDailyCost += dailyCost
          }
        }
      })

      if (totalDailyCost > 0) {
        this.avgDailyCost = '¥' + totalDailyCost.toFixed(2)
      } else {
        this.avgDailyCost = '-'
      }

      this.idleDailyCost = idleDailyCost
      this.idleDailyCostText = idleDailyCost > 0 ? '¥' + idleDailyCost.toFixed(2) : '-'

      // 日均成本排行（最低的5个，即用得最久最划算的）
      const ranked = itemsWithCost
        .map(item => ({
          name: item.name,
          dailyCost: calcDailyCost(item.price, item.buyTime),
          dailyCostText: '¥' + calcDailyCost(item.price, item.buyTime).toFixed(2) + '/天',
          days: calcUseDays(item.buyTime),
          daysText: formatUseDays(item.buyTime)
        }))
        .filter(item => item.dailyCost !== null)
        .sort((a, b) => b.dailyCost - a.dailyCost)
        .slice(0, 5)

      this.costRankList = ranked
    },

    // 计算品类数据
    calcCategoryData() {
      const categories = {}
      this.goodsList.forEach(item => {
        const name = item.categoryName || '未分类'
        if (!categories[name]) {
          categories[name] = 0
        }
        categories[name]++
      })

      const sorted = Object.entries(categories)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)

      this.categoryData = sorted.map(([name, count]) => ({
        name,
        count,
        percent: this.totalCount > 0 ? Math.round((count / this.totalCount) * 100) : 0
      }))
    },

    // 获取状态数量
    getStatusCount(status) {
      return this.goodsList.filter(item => item.status == status).length
    },

    // 获取状态百分比
    getStatusPercent(status) {
      if (this.totalCount === 0) return 0
      const count = this.getStatusCount(status)
      return Math.round((count / this.totalCount) * 100)
    },

    // 绘制饼图
    drawPieChart() {
      if (this.categoryData.length === 0) return

      const ctx = uni.createCanvasContext('pieChart', this)
      const centerX = 150
      const centerY = 150
      const radius = 120
      let startAngle = -Math.PI / 2

      this.categoryData.forEach((item, index) => {
        const sliceAngle = (item.count / this.totalCount) * 2 * Math.PI
        const endAngle = startAngle + sliceAngle

        ctx.beginPath()
        ctx.moveTo(centerX, centerY)
        ctx.arc(centerX, centerY, radius, startAngle, endAngle)
        ctx.closePath()
        ctx.setFillStyle(this.chartColors[index % this.chartColors.length])
        ctx.fill()

        startAngle = endAngle
      })

      // 中心白色圆（环形图效果）
      ctx.beginPath()
      ctx.arc(centerX, centerY, 60, 0, 2 * Math.PI)
      ctx.setFillStyle('#FFFFFF')
      ctx.fill()

      ctx.draw(false, () => {
        setTimeout(() => {
          uni.canvasToTempFilePath({
            canvasId: 'pieChart',
            x: 0, y: 0,
            width: 300, height: 300,
            destWidth: 600, destHeight: 600,
            success: (res) => { this.pieChartImg = res.tempFilePath },
            fail: () => {}
          }, this)
        }, 200)
      })
    },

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
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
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
  font-weight: 600;
  color: #1C1C1E;
}

/* 统计滚动区域 */
.stats-scroll {
  height: calc(100vh - 200rpx);
}

/* 总览卡片 */
.overview-card {
  background-color: #FFFFFF;
  margin: 24rpx;
  border-radius: 20rpx;
  padding: 40rpx 32rpx;
  display: flex;
  align-items: center;
  justify-content: space-around;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.overview-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.overview-value {
  font-size: 44rpx;
  font-weight: 700;
  color: #1C1C1E;
  margin-bottom: 8rpx;
}

.overview-label {
  font-size: 24rpx;
  color: #8E8E93;
}

.overview-divider {
  width: 2rpx;
  height: 60rpx;
  background-color: #E5E5EA;
}

/* 统计卡片 */
.stats-card {
  background-color: #FFFFFF;
  margin: 0 24rpx 20rpx;
  border-radius: 20rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.card-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1C1C1E;
}

.card-subtitle {
  font-size: 24rpx;
  color: #8E8E93;
}

/* 闲置资产统计 */
.idle-stats {
  display: flex;
  justify-content: space-around;
  margin-bottom: 32rpx;
}

.idle-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.idle-value {
  font-size: 36rpx;
  font-weight: 700;
  color: #1C1C1E;
  margin-bottom: 8rpx;
}

.idle-label {
  font-size: 22rpx;
  color: #8E8E93;
}

/* 闲置进度条 */
.idle-bar-wrapper {
  padding: 0 16rpx;
}

.idle-bar {
  height: 16rpx;
  background-color: #F2F2F7;
  border-radius: 999rpx;
  overflow: hidden;
  margin-bottom: 12rpx;
}

.idle-bar-fill {
  height: 100%;
  background-color: #FF9500;
  border-radius: 999rpx;
}

.idle-bar-labels {
  display: flex;
  justify-content: space-between;
}

.bar-label {
  font-size: 22rpx;
  color: #8E8E93;
}

/* 图表区域 */
.chart-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.pie-chart {
  width: 300px;
  height: 300px;
}

.offscreen {
  position: fixed;
  left: -2000px;
  top: -2000px;
}

.pie-chart-img {
  width: 300px;
  height: 300px;
  margin-bottom: 24rpx;
}

/* 图例 */
.legend-list {
  width: 100%;
}

.legend-item {
  display: flex;
  align-items: center;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #F2F2F7;
}

.legend-item:last-child {
  border-bottom: none;
}

.legend-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  margin-right: 16rpx;
  flex-shrink: 0;
}

.legend-name {
  flex: 1;
  font-size: 26rpx;
  color: #1C1C1E;
}

.legend-value {
  font-size: 26rpx;
  color: #3C3C43;
  margin-right: 16rpx;
}

.legend-percent {
  font-size: 26rpx;
  color: #8E8E93;
  width: 80rpx;
  text-align: right;
}

/* 状态分布 */
.status-distribution {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.status-bar-item {
  display: flex;
  flex-direction: column;
}

.status-bar-header {
  display: flex;
  align-items: center;
  margin-bottom: 8rpx;
}

.status-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  margin-right: 12rpx;
}

.status-bar-name {
  flex: 1;
  font-size: 26rpx;
  color: #1C1C1E;
}

.status-bar-count {
  font-size: 26rpx;
  color: #8E8E93;
}

.status-bar {
  height: 12rpx;
  background-color: #F2F2F7;
  border-radius: 999rpx;
  overflow: hidden;
}

.status-bar-fill {
  height: 100%;
  border-radius: 999rpx;
}

/* 空图表 */
.empty-chart {
  padding: 60rpx 0;
  text-align: center;
}

.empty-text {
  font-size: 26rpx;
  color: #8E8E93;
}

/* 日均成本统计 */
.cost-overview {
  display: flex;
  gap: 20rpx;
  margin-bottom: 24rpx;
}

.cost-avg {
  flex: 1;
  background-color: #F2F2F7;
  border-radius: 16rpx;
  padding: 24rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.cost-avg-label {
  font-size: 24rpx;
  color: #8E8E93;
  margin-bottom: 8rpx;
}

.cost-avg-value {
  font-size: 36rpx;
  font-weight: 700;
  color: #007AFF;
}

.cost-warn {
  color: #FF3B30;
}

/* 排行 */
.cost-rank {
  margin-top: 8rpx;
}

.rank-title {
  font-size: 26rpx;
  color: #3C3C43;
  font-weight: 500;
  margin-bottom: 16rpx;
}

.rank-item {
  display: flex;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #F2F2F7;
}

.rank-item:last-child {
  border-bottom: none;
}

.rank-index {
  width: 44rpx;
  height: 44rpx;
  border-radius: 12rpx;
  background-color: #F2F2F7;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  font-weight: 600;
  color: #8E8E93;
  margin-right: 16rpx;
  flex-shrink: 0;
}

.rank-1 {
  background-color: rgba(0, 122, 255, 0.1);
  color: #007AFF;
}

.rank-2 {
  background-color: rgba(52, 199, 89, 0.1);
  color: #34C759;
}

.rank-3 {
  background-color: rgba(255, 149, 0, 0.1);
  color: #FF9500;
}

.rank-info {
  flex: 1;
  min-width: 0;
}

.rank-name {
  font-size: 28rpx;
  color: #1C1C1E;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rank-days {
  font-size: 22rpx;
  color: #8E8E93;
}

.rank-cost {
  font-size: 28rpx;
  font-weight: 600;
  color: #34C759;
  flex-shrink: 0;
  margin-left: 16rpx;
}

/* 底部间距 */
.bottom-spacer {
  height: 40rpx;
}
</style>
