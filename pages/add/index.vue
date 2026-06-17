<template>
  <view class="container">
    <!-- 顶部导航栏 -->
    <view class="nav-bar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="nav-content">
        <view class="nav-back" @tap="goBack">
          <text class="back-icon">‹</text>
        </view>
        <text class="nav-title">{{ isEdit ? '编辑物品' : '新增物品' }}</text>
        <view class="nav-right"></view>
      </view>
    </view>

    <!-- 表单内容 -->
    <view class="form-content">
      <!-- 基础信息 -->
      <view class="form-group">
        <view class="group-title">基础信息</view>
        <view class="form-item">
          <text class="item-label">物品名称</text>
          <input
            class="item-input"
            type="text"
            placeholder="请输入物品名称"
            placeholder-style="color: #C7C7CC"
            :value="formData.name"
            @input="formData.name = $event.detail.value"
          />
        </view>
        <view class="form-item" @tap="showCategoryPicker">
          <text class="item-label">所属分类</text>
          <view class="item-value">
            <text :class="{ placeholder: !formData.categoryName }">
              {{ formData.categoryName || '请选择分类' }}
            </text>
            <text class="item-arrow">›</text>
          </view>
        </view>
      </view>

      <!-- 资产信息 -->
      <view class="form-group">
        <view class="group-title">资产信息</view>
        <view class="form-item">
          <text class="item-label">购入价格</text>
          <view class="price-input-wrapper">
            <text class="price-symbol">¥</text>
            <input
              class="item-input price-input"
              type="digit"
              placeholder="0.00"
              placeholder-style="color: #C7C7CC"
              :value="formData.price"
              @input="formData.price = $event.detail.value"
            />
          </view>
        </view>
        <!-- 购入时间 - 用picker直接包裹 -->
        <picker mode="date" :value="formData.buyTime || ''" @change="onBuyTimeChange">
          <view class="form-item">
            <text class="item-label">购入时间</text>
            <view class="item-value">
              <text :class="{ placeholder: !formData.buyTime }">
                {{ formData.buyTime || '请选择日期' }}
              </text>
              <text class="item-arrow">›</text>
            </view>
          </view>
        </picker>
      </view>

      <!-- 状态时效 -->
      <view class="form-group">
        <view class="group-title">状态时效</view>
        <view class="form-item" @tap="showStatusPicker">
          <text class="item-label">使用状态</text>
          <view class="item-value">
            <view class="status-tag" v-if="formData.status" :style="{ backgroundColor: getStatusBg(formData.status) }">
              <text :style="{ color: getStatusColor(formData.status) }">{{ getStatusText(formData.status) }}</text>
            </view>
            <text class="placeholder" v-else>请选择状态</text>
            <text class="item-arrow">›</text>
          </view>
        </view>
        <!-- 保修到期 - 用picker直接包裹 -->
        <picker mode="date" :value="formData.warrantyEnd || ''" @change="onWarrantyChange">
          <view class="form-item">
            <text class="item-label">保修到期</text>
            <view class="item-value">
              <text :class="{ placeholder: !formData.warrantyEnd }">
                {{ formData.warrantyEnd || '请选择日期' }}
              </text>
              <text class="item-arrow">›</text>
            </view>
          </view>
        </picker>
      </view>

      <!-- 补充内容 -->
      <view class="form-group">
        <view class="group-title">补充内容</view>
        <!-- 图片上传 -->
        <view class="form-item-vertical">
          <text class="item-label">物品照片</text>
          <view class="image-list">
            <view class="image-item" v-for="(img, index) in formData.images" :key="index">
              <image class="preview-img" :src="img" mode="aspectFill" @tap="previewImage(index)" />
              <view class="delete-img" @tap.stop="deleteImage(index)">
                <text class="delete-icon">×</text>
              </view>
            </view>
            <view class="add-image" @tap="chooseImage" v-if="formData.images.length < 9">
              <text class="add-icon">+</text>
              <text class="add-text">{{ formData.images.length }}/9</text>
            </view>
          </view>
        </view>
        <!-- 备注 -->
        <view class="form-item-vertical">
          <text class="item-label">备注</text>
          <textarea
            class="item-textarea"
            placeholder="添加备注信息..."
            placeholder-style="color: #C7C7CC"
            :value="formData.remark"
            @input="formData.remark = $event.detail.value"
            :maxlength="500"
          />
          <text class="char-count">{{ (formData.remark || '').length }}/500</text>
        </view>
      </view>

      <!-- 底部间距 -->
      <view class="bottom-spacer"></view>
    </view>

    <!-- 底部提交按钮 -->
    <view class="bottom-bar">
      <view class="submit-btn" @tap="submitForm">
        <text>{{ isEdit ? '保存修改' : '提交保存' }}</text>
      </view>
    </view>

    <!-- 图片裁剪弹窗 -->
    <image-cropper
      :src="cropSrc"
      :visible="showCropper"
      @crop="onCropConfirm"
      @cancel="onCropCancel"
    />

    <!-- 分类选择弹窗 -->
    <view class="picker-mask" v-if="showCategory" @tap="showCategory = false">
      <view class="picker-container" @tap.stop>
        <view class="picker-header">
          <text class="picker-cancel" @tap="showCategory = false">取消</text>
          <text class="picker-title">选择分类</text>
          <text class="picker-confirm" @tap="confirmCategory">确定</text>
        </view>
        <scroll-view scroll-y class="picker-body">
          <view
            class="picker-item"
            :class="{ selected: tempCategory === item.id }"
            v-for="item in categoryList"
            :key="item.id"
            @tap="tempCategory = item.id"
          >
            <text>{{ item.name }}</text>
            <text class="check-icon" v-if="tempCategory === item.id">✓</text>
          </view>
          <view class="picker-item add-category" @tap="addCategory">
            <text class="add-cat-icon">+</text>
            <text>自定义分类</text>
          </view>
        </scroll-view>
      </view>
    </view>

    <!-- 状态选择弹窗 -->
    <view class="picker-mask" v-if="showStatus" @tap="showStatus = false">
      <view class="picker-container" @tap.stop>
        <view class="picker-header">
          <text class="picker-cancel" @tap="showStatus = false">取消</text>
          <text class="picker-title">选择状态</text>
          <text class="picker-confirm" @tap="confirmStatus">确定</text>
        </view>
        <scroll-view scroll-y class="picker-body">
          <view
            class="picker-item"
            :class="{ selected: tempStatus === key }"
            v-for="(val, key) in statusMap"
            :key="key"
            @tap="tempStatus = key"
          >
            <view class="status-option">
              <view class="status-dot" :style="{ backgroundColor: val.color }"></view>
              <text>{{ val.text }}</text>
            </view>
            <text class="check-icon" v-if="tempStatus === key">✓</text>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script>
import { GOODS_STATUS } from '@/utils/common.js'
import { getStatusBarHeight } from '@/utils/system.js'
import ImageCropper from '@/components/image-cropper/image-cropper.vue'

export default {
  components: { ImageCropper },
  data() {
    return {
      statusBarHeight: 0,
      isEdit: false,
      editId: '',
      formData: {
        name: '',
        categoryId: '',
        categoryName: '',
        price: '',
        buyTime: '',
        status: '',
        warrantyEnd: '',
        images: [],
        remark: ''
      },
      categoryList: [],
      statusMap: GOODS_STATUS,
      showCategory: false,
      showStatus: false,
      tempCategory: '',
      tempStatus: '',
      showCropper: false,
      cropSrc: '',
      tempCropFiles: []
    }
  },
  onLoad(options) {
    this.statusBarHeight = getStatusBarHeight()
    this.loadCategories()

    if (options.id) {
      this.isEdit = true
      this.editId = options.id
      this.loadGoodsDetail(options.id)
    }
  },
  methods: {
    loadCategories() {
      try {
        this.categoryList = uni.getStorageSync('hw_categories') || []
      } catch (e) {
        console.error('读取分类失败:', e)
      }
    },

    loadGoodsDetail(id) {
      try {
        const goodsList = uni.getStorageSync('hw_goods') || []
        const goods = goodsList.find(item => item.id === id)
        if (goods) {
          this.formData = {
            name: goods.name || '',
            categoryId: goods.categoryId || '',
            categoryName: goods.categoryName || '',
            price: goods.price ? String(goods.price) : '',
            buyTime: goods.buyTime || '',
            status: goods.status || '',
            warrantyEnd: goods.warrantyEnd || '',
            images: goods.images || [],
            remark: goods.remark || ''
          }
        }
      } catch (e) {
        console.error('读取物品详情失败:', e)
      }
    },

    onBuyTimeChange(e) {
      this.formData.buyTime = e.detail.value
    },

    onWarrantyChange(e) {
      this.formData.warrantyEnd = e.detail.value
    },

    showCategoryPicker() {
      this.tempCategory = this.formData.categoryId
      this.showCategory = true
    },

    confirmCategory() {
      const category = this.categoryList.find(item => item.id === this.tempCategory)
      if (category) {
        this.formData.categoryId = category.id
        this.formData.categoryName = category.name
      }
      this.showCategory = false
    },

    addCategory() {
      uni.showModal({
        title: '新增分类',
        editable: true,
        placeholderText: '请输入分类名称',
        success: (res) => {
          if (res.confirm && res.content) {
            const name = res.content.trim()
            if (name) {
              const newCategory = {
                id: 'cat_' + Date.now(),
                name: name,
                createTime: new Date().toISOString()
              }
              this.categoryList.push(newCategory)
              uni.setStorageSync('hw_categories', this.categoryList)
              this.formData.categoryId = newCategory.id
              this.formData.categoryName = newCategory.name
              this.showCategory = false
            }
          }
        }
      })
    },

    showStatusPicker() {
      this.tempStatus = this.formData.status
      this.showStatus = true
    },

    confirmStatus() {
      this.formData.status = this.tempStatus
      this.showStatus = false
    },

    chooseImage() {
      const count = 9 - this.formData.images.length
      uni.chooseImage({
        count: count,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const validFiles = res.tempFiles.filter(file => {
            if (file.size > 5 * 1024 * 1024) {
              uni.showToast({ title: '图片不能超过5MB', icon: 'none' })
              return false
            }
            return true
          })
          if (validFiles.length > 0) {
            this.tempCropFiles = validFiles.map(file => file.path)
            this.cropSrc = this.tempCropFiles[0]
            this.showCropper = true
          }
        }
      })
    },

    onCropConfirm(croppedPath) {
      this.formData.images = [...this.formData.images, croppedPath].slice(0, 9)
      this.showCropper = false
      // 如果还有待裁剪的图片，继续裁剪下一张
      this.tempCropFiles.shift()
      if (this.tempCropFiles.length > 0 && this.formData.images.length < 9) {
        setTimeout(() => {
          this.cropSrc = this.tempCropFiles[0]
          this.showCropper = true
        }, 300)
      }
    },

    onCropCancel() {
      this.showCropper = false
      this.tempCropFiles = []
    },

    previewImage(index) {
      uni.previewImage({
        current: index,
        urls: this.formData.images
      })
    },

    deleteImage(index) {
      this.formData.images.splice(index, 1)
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

    validateForm() {
      if (!this.formData.name.trim()) {
        uni.showToast({ title: '请输入物品名称', icon: 'none' })
        return false
      }
      if (!this.formData.status) {
        uni.showToast({ title: '请选择使用状态', icon: 'none' })
        return false
      }
      return true
    },

    submitForm() {
      if (!this.validateForm()) return

      uni.showLoading({ title: '保存中...', mask: true })

      try {
        let goodsList = uni.getStorageSync('hw_goods') || []

        const goodsData = {
          id: this.isEdit ? this.editId : 'goods_' + Date.now(),
          name: this.formData.name.trim(),
          categoryId: this.formData.categoryId,
          categoryName: this.formData.categoryName,
          price: this.formData.price ? parseFloat(this.formData.price) : null,
          buyTime: this.formData.buyTime || null,
          status: parseInt(this.formData.status),
          warrantyEnd: this.formData.warrantyEnd || null,
          images: this.formData.images,
          remark: this.formData.remark || '',
          createTime: this.isEdit ? undefined : new Date().toISOString(),
          updateTime: new Date().toISOString()
        }

        if (this.isEdit) {
          const index = goodsList.findIndex(item => item.id === this.editId)
          if (index > -1) {
            goodsData.createTime = goodsList[index].createTime
            goodsList[index] = { ...goodsList[index], ...goodsData }
          }
        } else {
          goodsList.push(goodsData)
        }

        uni.setStorageSync('hw_goods', goodsList)

        setTimeout(() => {
          uni.hideLoading()
          uni.showToast({
            title: this.isEdit ? '修改成功' : '添加成功',
            icon: 'success'
          })
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
        }, 500)
      } catch (e) {
        uni.hideLoading()
        console.error('保存失败:', e)
        uni.showToast({ title: '保存失败', icon: 'none' })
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
  background-color: #FFFFFF;
  border-bottom: 1rpx solid #E5E5EA;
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

/* 表单内容区域 */
.form-content {
  padding-top: calc(112rpx + env(safe-area-inset-top));
  padding-bottom: 180rpx;
}

/* 表单分组 */
.form-group {
  margin-top: 20rpx;
  background-color: #FFFFFF;
}

.group-title {
  font-size: 24rpx;
  color: #8E8E93;
  text-transform: uppercase;
  padding: 24rpx 32rpx 12rpx;
}

/* 表单项 */
.form-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 32rpx;
  border-bottom: 1rpx solid #F2F2F7;
  min-height: 96rpx;
}

.form-item:last-child {
  border-bottom: none;
}

.form-item-vertical {
  padding: 28rpx 32rpx;
  border-bottom: 1rpx solid #F2F2F7;
}

.form-item-vertical:last-child {
  border-bottom: none;
}

.item-label {
  font-size: 30rpx;
  color: #1C1C1E;
  flex-shrink: 0;
  margin-right: 24rpx;
}

.item-input {
  flex: 1;
  text-align: right;
  font-size: 30rpx;
  color: #1C1C1E;
  height: 48rpx;
}

.item-value {
  display: flex;
  align-items: center;
  flex: 1;
  justify-content: flex-end;
}

.item-value text {
  font-size: 30rpx;
  color: #1C1C1E;
}

.placeholder {
  color: #C7C7CC;
}

.item-arrow {
  font-size: 36rpx;
  color: #C7C7CC;
  margin-left: 12rpx;
  font-weight: 300;
}

/* 价格输入 */
.price-input-wrapper {
  display: flex;
  align-items: center;
  flex: 1;
  justify-content: flex-end;
}

.price-symbol {
  font-size: 30rpx;
  color: #1C1C1E;
  margin-right: 8rpx;
}

.price-input {
  text-align: right;
}

/* 状态标签 */
.status-tag {
  display: inline-flex;
  padding: 6rpx 20rpx;
  border-radius: 999rpx;
  font-size: 24rpx;
  font-weight: 500;
}

/* 图片列表 */
.image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 16rpx;
}

.image-item {
  position: relative;
  width: 200rpx;
  height: 200rpx;
}

.preview-img {
  width: 200rpx;
  height: 200rpx;
  border-radius: 16rpx;
  background-color: #F2F2F7;
}

.delete-img {
  position: absolute;
  top: -12rpx;
  right: -12rpx;
  width: 40rpx;
  height: 40rpx;
  background-color: #FF3B30;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 12rpx rgba(255, 59, 48, 0.3);
}

.delete-icon {
  color: #FFFFFF;
  font-size: 28rpx;
  font-weight: 600;
  line-height: 1;
}

.add-image {
  width: 200rpx;
  height: 200rpx;
  background-color: #F2F2F7;
  border: 2rpx dashed #C7C7CC;
  border-radius: 16rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.add-image:active {
  background-color: #E5E5EA;
}

.add-icon {
  font-size: 48rpx;
  color: #8E8E93;
  font-weight: 300;
  margin-bottom: 8rpx;
}

.add-text {
  font-size: 22rpx;
  color: #8E8E93;
}

/* 备注文本域 */
.item-textarea {
  width: 100%;
  height: 200rpx;
  font-size: 28rpx;
  color: #1C1C1E;
  padding: 16rpx 0;
  line-height: 1.6;
  margin-top: 12rpx;
}

.char-count {
  display: block;
  text-align: right;
  font-size: 22rpx;
  color: #8E8E93;
  margin-top: 8rpx;
}

/* 底部间距 */
.bottom-spacer {
  height: 40rpx;
}

/* 底部按钮 */
.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #FFFFFF;
  padding: 24rpx 32rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.05);
  z-index: 100;
}

.submit-btn {
  background-color: #007AFF;
  border-radius: 999rpx;
  height: 96rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(0, 122, 255, 0.3);
}

.submit-btn:active {
  opacity: 0.8;
  transform: scale(0.98);
}

.submit-btn text {
  font-size: 32rpx;
  font-weight: 600;
  color: #FFFFFF;
}

/* 选择器弹窗 */
.picker-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: flex-end;
}

.picker-container {
  width: 100%;
  background-color: #FFFFFF;
  border-radius: 24rpx 24rpx 0 0;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
}

.picker-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 32rpx;
  border-bottom: 1rpx solid #E5E5EA;
}

.picker-cancel {
  font-size: 30rpx;
  color: #8E8E93;
}

.picker-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #1C1C1E;
}

.picker-confirm {
  font-size: 30rpx;
  color: #007AFF;
  font-weight: 500;
}

.picker-body {
  max-height: 60vh;
  padding: 16rpx 0;
}

.picker-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 32rpx;
  font-size: 30rpx;
  color: #1C1C1E;
}

.picker-item:active {
  background-color: #F2F2F7;
}

.picker-item.selected {
  color: #007AFF;
}

.check-icon {
  color: #007AFF;
  font-size: 36rpx;
  font-weight: 600;
}

.add-category {
  color: #007AFF;
  border-top: 1rpx solid #E5E5EA;
  margin-top: 8rpx;
  padding-top: 24rpx;
}

.add-cat-icon {
  font-size: 36rpx;
  margin-right: 12rpx;
  font-weight: 300;
}

.status-option {
  display: flex;
  align-items: center;
}

.status-dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 50%;
  margin-right: 16rpx;
}
</style>
