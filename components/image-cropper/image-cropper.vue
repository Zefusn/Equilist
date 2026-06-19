<template>
  <view class="cropper-modal" v-if="visible">
    <!-- 顶部提示 -->
    <view class="cropper-header">
      <text class="cropper-hint">拖动调整位置，双指缩放</text>
    </view>

    <!-- 裁剪区域 -->
    <view class="cropper-body">
      <!-- 可拖动缩放的图片 -->
      <image
        class="drag-img"
        :src="src"
        mode="aspectFit"
        :style="imgStyle"
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
      />

      <!-- 裁剪框 + box-shadow 遮罩 -->
      <view class="crop-frame" :style="frameStyle">
        <view class="crop-corner corner-tl"></view>
        <view class="crop-corner corner-tr"></view>
        <view class="crop-corner corner-bl"></view>
        <view class="crop-corner corner-br"></view>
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

    <!-- 隐藏画布 -->
    <canvas
      canvas-id="cropCanvas"
      class="export-canvas"
      :style="{ width: canvasSize + 'px', height: canvasSize + 'px' }"
    ></canvas>
  </view>
</template>

<script>
export default {
  name: 'ImageCropper',
  props: {
    src: { type: String, default: '' },
    visible: { type: Boolean, default: false }
  },
  data() {
    const sys = uni.getSystemInfoSync()
    const sw = sys.windowWidth
    const cropSize = Math.floor(sw * 0.75)
    return {
      sw,
      sh: sys.windowHeight,
      cropSize,
      cropX: 0,
      cropY: 0,
      imgW: 0,
      imgH: 0,
      imgX: 0,
      imgY: 0,
      scale: 1,
      canvasSize: 800,
      touching: false,
      lastX1: 0,
      lastY1: 0,
      lastX2: 0,
      lastY2: 0,
      isPinch: false
    }
  },
  computed: {
    imgStyle() {
      return {
        width: this.imgW + 'px',
        height: this.imgH + 'px',
        left: this.imgX + 'px',
        top: this.imgY + 'px'
      }
    },
    frameStyle() {
      return {
        width: this.cropSize + 'px',
        height: this.cropSize + 'px',
        left: this.cropX + 'px',
        top: this.cropY + 'px'
      }
    }
  },
  watch: {
    visible(v) {
      if (v && this.src) this.$nextTick(() => this.initImage())
    }
  },
  methods: {
    initImage() {
      // 查询裁剪框实际位置
      uni.createSelectorQuery().in(this).select('.crop-frame').boundingClientRect(rect => {
        if (rect) {
          this.cropX = rect.left
          this.cropY = rect.top
          this.cropSize = rect.width
        }
        this.loadImage()
      }).exec()
    },

    loadImage() {
      uni.getImageInfo({
        src: this.src,
        success: (info) => {
          const { width, height } = info
          const r = Math.max(this.cropSize / width, this.cropSize / height)
          this.imgW = Math.floor(width * r)
          this.imgH = Math.floor(height * r)
          this.scale = 1
          this.imgX = this.cropX - Math.floor((this.imgW - this.cropSize) / 2)
          this.imgY = this.cropY - Math.floor((this.imgH - this.cropSize) / 2)
        },
        fail: () => {
          uni.showToast({ title: '图片加载失败', icon: 'none' })
          this.onCancel()
        }
      })
    },

    getTouches(e) {
      const t = e.touches
      if (t.length === 1) return [{ x: t[0].clientX, y: t[0].clientY }]
      return [
        { x: t[0].clientX, y: t[0].clientY },
        { x: t[1].clientX, y: t[1].clientY }
      ]
    },

    onTouchStart(e) {
      const pts = this.getTouches(e)
      this.touching = true
      if (pts.length === 2) {
        this.isPinch = true
        this.lastX1 = pts[0].x
        this.lastY1 = pts[0].y
        this.lastX2 = pts[1].x
        this.lastY2 = pts[1].y
      } else {
        this.isPinch = false
        this.lastX1 = pts[0].x
        this.lastY1 = pts[0].y
      }
    },

    onTouchMove(e) {
      if (!this.touching) return
      e.preventDefault && e.preventDefault()
      const pts = this.getTouches(e)

      if (this.isPinch && pts.length === 2) {
        const d0 = Math.hypot(this.lastX2 - this.lastX1, this.lastY2 - this.lastY1)
        const d1 = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
        if (d0 > 10) {
          const s = Math.min(Math.max(this.scale * (d1 / d0), 1), 3)
          const cx = (pts[0].x + pts[1].x) / 2
          const cy = (pts[0].y + pts[1].y) / 2
          const ratio = s / this.scale
          this.imgX = cx - (cx - this.imgX) * ratio
          this.imgY = cy - (cy - this.imgY) * ratio
          this.scale = s
          this.lastX1 = pts[0].x
          this.lastY1 = pts[0].y
          this.lastX2 = pts[1].x
          this.lastY2 = pts[1].y
        }
      } else if (!this.isPinch && pts.length === 1) {
        this.imgX += pts[0].x - this.lastX1
        this.imgY += pts[0].y - this.lastY1
        this.lastX1 = pts[0].x
        this.lastY1 = pts[0].y
      }
    },

    onTouchEnd() {
      this.touching = false
      this.isPinch = false
    },

    onCancel() {
      this.$emit('cancel')
    },

    onConfirm() {
      uni.showLoading({ title: '裁剪中...', mask: true })

      const ctx = uni.createCanvasContext('cropCanvas', this)
      const s = this.scale
      const cs = this.canvasSize
      const sx = (this.cropX - this.imgX) / s
      const sy = (this.cropY - this.imgY) / s
      const sr = this.cropSize / s

      ctx.clearRect(0, 0, cs, cs)
      ctx.drawImage(this.src, sx, sy, sr, sr, 0, 0, cs, cs)

      ctx.draw(false, () => {
        setTimeout(() => {
          uni.canvasToTempFilePath({
            canvasId: 'cropCanvas',
            x: 0, y: 0,
            width: cs, height: cs,
            destWidth: cs, destHeight: cs,
            success: (res) => {
              uni.hideLoading()
              this.$emit('crop', res.tempFilePath)
            },
            fail: (err) => {
              uni.hideLoading()
              console.error('裁剪失败:', err)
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
  top: 0; left: 0; right: 0; bottom: 0;
  background-color: #000;
  z-index: 9999;
  display: flex;
  flex-direction: column;
}

.cropper-header {
  padding: 40rpx 0 20rpx;
  text-align: center;
  flex-shrink: 0;
}

.cropper-hint {
  font-size: 26rpx;
  color: rgba(255,255,255,0.6);
}

.cropper-body {
  flex: 1;
  position: relative;
  overflow: hidden;
}

/* 图片 */
.drag-img {
  position: absolute;
  display: block;
}

/* 裁剪框 + box-shadow 遮罩 */
.crop-frame {
  position: absolute;
  border: 1px solid rgba(255,255,255,0.8);
  box-sizing: border-box;
  box-shadow: 0 0 0 2000rpx rgba(0,0,0,0.55);
  z-index: 10;
  pointer-events: none;
}

.crop-corner {
  position: absolute;
  width: 40rpx;
  height: 40rpx;
}

.corner-tl {
  top: -1px; left: -1px;
  border-top: 6rpx solid #fff;
  border-left: 6rpx solid #fff;
}

.corner-tr {
  top: -1px; right: -1px;
  border-top: 6rpx solid #fff;
  border-right: 6rpx solid #fff;
}

.corner-bl {
  bottom: -1px; left: -1px;
  border-bottom: 6rpx solid #fff;
  border-left: 6rpx solid #fff;
}

.corner-br {
  bottom: -1px; right: -1px;
  border-bottom: 6rpx solid #fff;
  border-right: 6rpx solid #fff;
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
  background-color: rgba(255,255,255,0.15);
}

.cropper-btn.cancel text {
  color: rgba(255,255,255,0.8);
  font-size: 30rpx;
}

.cropper-btn.confirm {
  background-color: #007AFF;
}

.cropper-btn.confirm text {
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
}

.export-canvas {
  position: fixed;
  left: -2000px;
  top: -2000px;
}
</style>
