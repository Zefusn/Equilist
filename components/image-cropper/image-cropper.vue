<template>
  <view class="cropper-modal" v-if="visible" @touchmove.prevent>
    <!-- 顶部提示 -->
    <view class="cropper-header">
      <text class="cropper-hint">拖动图片调整位置，双指缩放</text>
    </view>

    <!-- 裁剪区域 -->
    <view class="cropper-body">
      <!-- 图片（可拖动） -->
      <movable-area class="move-area">
        <movable-view
          class="move-view"
          direction="all"
          :x="offsetX"
          :y="offsetY"
          :scale="true"
          :scale-min="scaleMin"
          :scale-max="3"
          :scale-value="scale"
          damping="20"
          friction="5"
          @scale="onScale"
          @change="onMove"
        >
          <image
            class="source-img"
            :src="src"
            mode="aspectFit"
            :style="imgStyle"
          />
        </movable-view>
      </movable-area>

      <!-- 裁剪框遮罩 -->
      <view class="mask-layer">
        <!-- 四个遮罩区域 -->
        <view class="mask-top" :style="maskTopStyle"></view>
        <view class="mask-bottom" :style="maskBottomStyle"></view>
        <view class="mask-left" :style="maskLeftStyle"></view>
        <view class="mask-right" :style="maskRightStyle"></view>
        <!-- 裁剪框 -->
        <view class="crop-frame" :style="cropFrameStyle">
          <view class="crop-corner crop-corner-tl"></view>
          <view class="crop-corner crop-corner-tr"></view>
          <view class="crop-corner crop-corner-bl"></view>
          <view class="crop-corner crop-corner-br"></view>
        </view>
      </view>
    </view>

    <!-- 底部操作栏 -->
    <view class="cropper-footer">
      <view class="cropper-btn cancel" @tap="onCancel">
        <text>取消</text>
      </view>
      <view class="cropper-btn confirm" @tap="onConfirm">
        <text>确定裁剪</text>
      </view>
    </view>

    <!-- 隐藏的画布用于导出 -->
    <canvas
      class="export-canvas"
      canvas-id="cropCanvas"
      :style="{ width: canvasSize + 'px', height: canvasSize + 'px' }"
    ></canvas>
  </view>
</template>

<script>
export default {
  name: 'ImageCropper',
  props: {
    src: {
      type: String,
      default: ''
    },
    visible: {
      type: Boolean,
      default: false
    }
  },
  data() {
    const sysInfo = uni.getSystemInfoSync()
    const screenWidth = sysInfo.windowWidth
    // 裁剪框占屏幕宽度 80%
    const cropSize = Math.floor(screenWidth * 0.8)
    const cropLeft = Math.floor((screenWidth - cropSize) / 2)
    const cropperTop = 180 // 顶部提示区高度
    const moveAreaHeight = sysInfo.windowHeight - cropperTop - 120 // 减去头尾

    return {
      screenWidth,
      screenHeight: sysInfo.windowHeight,
      cropSize,
      cropLeft,
      cropTop: Math.floor((moveAreaHeight - cropSize) / 2),
      moveAreaHeight,
      imgW: 0,
      imgH: 0,
      offsetX: 0,
      offsetY: 0,
      scale: 1,
      scaleMin: 1,
      lastMoveX: 0,
      lastMoveY: 0,
      canvasSize: 800
    }
  },
  computed: {
    imgStyle() {
      return {
        width: this.imgW + 'px',
        height: this.imgH + 'px'
      }
    },
    cropFrameStyle() {
      return {
        left: this.cropLeft + 'px',
        top: this.cropTop + 'px',
        width: this.cropSize + 'px',
        height: this.cropSize + 'px'
      }
    },
    maskTopStyle() {
      return { height: this.cropTop + 'px' }
    },
    maskBottomStyle() {
      const h = this.moveAreaHeight - this.cropTop - this.cropSize
      return { height: (h > 0 ? h : 0) + 'px' }
    },
    maskLeftStyle() {
      return {
        top: this.cropTop + 'px',
        width: this.cropLeft + 'px',
        height: this.cropSize + 'px'
      }
    },
    maskRightStyle() {
      return {
        top: this.cropTop + 'px',
        width: this.cropLeft + 'px',
        height: this.cropSize + 'px'
      }
    }
  },
  watch: {
    src(val) {
      if (val) this.initImage()
    },
    visible(val) {
      if (val && this.src) this.initImage()
    }
  },
  methods: {
    initImage() {
      uni.getImageInfo({
        src: this.src,
        success: (info) => {
          const { width, height } = info
          // 让图片短边至少等于裁剪框大小
          const ratio = Math.max(this.cropSize / width, this.cropSize / height)
          this.imgW = Math.floor(width * ratio)
          this.imgH = Math.floor(height * ratio)
          this.scaleMin = ratio > 1 ? 1 : 1

          // 居中放置
          this.offsetX = Math.floor((this.imgW - this.cropSize) / 2 - this.cropLeft)
          this.offsetY = Math.floor((this.imgH - this.cropSize) / 2 - this.cropTop)
          this.scale = 1
          this.lastMoveX = this.offsetX
          this.lastMoveY = this.offsetY
        },
        fail: () => {
          uni.showToast({ title: '图片加载失败', icon: 'none' })
          this.onCancel()
        }
      })
    },

    onMove(e) {
      this.lastMoveX = e.detail.x
      this.lastMoveY = e.detail.y
    },

    onScale(e) {
      this.scale = e.detail.scale
    },

    onCancel() {
      this.$emit('cancel')
    },

    onConfirm() {
      uni.showLoading({ title: '裁剪中...', mask: true })

      const ctx = uni.createCanvasContext('cropCanvas', this)

      // 计算裁剪区域在图片上的对应位置
      const ratio = this.scale
      // 图片相对于裁剪框左上角的偏移
      const imgOffsetX = this.lastMoveX + this.cropLeft
      const imgOffsetY = this.lastMoveY + this.cropTop

      // 绘制裁剪后的图片到画布
      ctx.clearRect(0, 0, this.canvasSize, this.canvasSize)
      ctx.drawImage(
        this.src,
        0, 0, // 源图起始（整张图）
        // 目标位置：将图片绘制到画布上，偏移使得裁剪区域正好在画布中
        -imgOffsetX / ratio,
        -imgOffsetY / ratio,
        this.imgW / ratio,
        this.imgH / ratio
      )

      ctx.draw(false, () => {
        setTimeout(() => {
          uni.canvasToTempFilePath({
            canvasId: 'cropCanvas',
            x: 0,
            y: 0,
            width: this.canvasSize,
            height: this.canvasSize,
            destWidth: this.canvasSize,
            destHeight: this.canvasSize,
            success: (res) => {
              uni.hideLoading()
              this.$emit('crop', res.tempFilePath)
            },
            fail: (err) => {
              uni.hideLoading()
              console.error('裁剪失败:', err)
              // 降级：返回原图
              this.$emit('crop', this.src)
            }
          }, this)
        }, 300)
      })
    }
  }
}
</script>

<style scoped>
.cropper-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #000000;
  z-index: 9999;
  display: flex;
  flex-direction: column;
}

.cropper-header {
  padding: 32rpx 0 16rpx;
  text-align: center;
  flex-shrink: 0;
}

.cropper-hint {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.6);
}

/* 裁剪区域 */
.cropper-body {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.move-area {
  width: 100%;
  height: 100%;
  background-color: #000000;
}

.move-view {
  display: flex;
  align-items: center;
  justify-content: center;
}

.source-img {
  display: block;
}

/* 遮罩层 */
.mask-layer {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
}

.mask-top {
  width: 100%;
  background-color: rgba(0, 0, 0, 0.55);
}

.mask-bottom {
  width: 100%;
  background-color: rgba(0, 0, 0, 0.55);
}

.mask-left {
  position: absolute;
  left: 0;
  background-color: rgba(0, 0, 0, 0.55);
}

.mask-right {
  position: absolute;
  right: 0;
  background-color: rgba(0, 0, 0, 0.55);
}

/* 裁剪框 */
.crop-frame {
  position: absolute;
  border: 2rpx solid rgba(255, 255, 255, 0.8);
  box-sizing: border-box;
}

/* 四角指示器 */
.crop-corner {
  position: absolute;
  width: 40rpx;
  height: 40rpx;
  border-color: #FFFFFF;
  border-style: solid;
  border-width: 0;
}

.crop-corner-tl {
  top: -2rpx;
  left: -2rpx;
  border-top-width: 6rpx;
  border-left-width: 6rpx;
}

.crop-corner-tr {
  top: -2rpx;
  right: -2rpx;
  border-top-width: 6rpx;
  border-right-width: 6rpx;
}

.crop-corner-bl {
  bottom: -2rpx;
  left: -2rpx;
  border-bottom-width: 6rpx;
  border-left-width: 6rpx;
}

.crop-corner-br {
  bottom: -2rpx;
  right: -2rpx;
  border-bottom-width: 6rpx;
  border-right-width: 6rpx;
}

/* 底部操作栏 */
.cropper-footer {
  display: flex;
  padding: 32rpx 48rpx;
  padding-bottom: calc(32rpx + env(safe-area-inset-bottom));
  flex-shrink: 0;
  gap: 32rpx;
}

.cropper-btn {
  flex: 1;
  height: 88rpx;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cropper-btn.cancel {
  background-color: rgba(255, 255, 255, 0.15);
}

.cropper-btn.cancel text {
  color: rgba(255, 255, 255, 0.8);
  font-size: 30rpx;
}

.cropper-btn.confirm {
  background-color: #007AFF;
}

.cropper-btn.confirm text {
  color: #FFFFFF;
  font-size: 30rpx;
  font-weight: 600;
}

/* 隐藏画布 */
.export-canvas {
  position: fixed;
  left: -2000px;
  top: -2000px;
  z-index: -1;
}
</style>
