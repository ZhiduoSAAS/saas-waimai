<template>
	<view v-if="visible" class="service-notify-wrap" :style="{ paddingTop: statusBarHeight + 'px' }">
		<view class="service-notify" @click="openChat">
			<view class="notify-avatar">
				<image v-if="brand.logo" :src="brand.logo" mode="aspectFill"></image>
				<text v-else>客</text>
			</view>
			<view class="notify-body">
				<view class="notify-title">{{ title }}</view>
				<view class="notify-preview">{{ preview }}</view>
			</view>
			<view class="notify-close" @click.stop="hide">×</view>
		</view>
	</view>
</template>

<script>
	import { cachedBrand } from '../common/js/brand.js'

	export default {
		name: 'ServiceNotify',
		data() {
			let statusBarHeight = 20
			try {
				statusBarHeight = uni.getSystemInfoSync().statusBarHeight || 20
			} catch (e) {}
			return {
				statusBarHeight,
				visible: false,
				title: '客服消息',
				preview: '',
				brand: cachedBrand(),
				timer: null
			}
		},
		mounted() {
			uni.$on('service:notify', this.onNotify)
		},
		beforeDestroy() {
			uni.$off('service:notify', this.onNotify)
			this.clearTimer()
		},
		methods: {
			onNotify(payload) {
				if (!payload) return
				this.brand = cachedBrand()
				this.title = payload.storeName ? `${payload.storeName} · 客服回复` : '客服消息'
				this.preview = payload.preview || '收到一条新消息'
				this.visible = true
				this.clearTimer()
				this.timer = setTimeout(() => {
					this.visible = false
				}, 5000)
			},
			clearTimer() {
				if (this.timer) clearTimeout(this.timer)
				this.timer = null
			},
			hide() {
				this.clearTimer()
				this.visible = false
			},
			openChat() {
				this.hide()
				const pages = getCurrentPages()
				const current = pages && pages[pages.length - 1]
				if (current && current.route === 'pages/user/service/index') return
				uni.navigateTo({ url: '/pages/user/service/index' })
			}
		}
	}
</script>

<style scoped>
	.service-notify-wrap {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 9999;
		padding-left: 20rpx;
		padding-right: 20rpx;
		box-sizing: border-box;
		pointer-events: none;
	}

	.service-notify {
		pointer-events: auto;
		margin-top: 16rpx;
		padding: 20rpx 24rpx;
		display: flex;
		align-items: center;
		background: #fff;
		border-radius: 20rpx;
		box-shadow: 0 10rpx 30rpx rgba(0, 0, 0, 0.16);
		border: 1rpx solid #f0f0f0;
	}

	.notify-avatar {
		width: 68rpx;
		height: 68rpx;
		border-radius: 50%;
		background: #63be72;
		color: #fff;
		font-size: 28rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		overflow: hidden;
	}

	.notify-avatar image {
		width: 100%;
		height: 100%;
	}

	.notify-body {
		flex: 1;
		min-width: 0;
		margin-left: 18rpx;
	}

	.notify-title {
		font-size: 26rpx;
		color: #333;
		font-weight: 600;
		line-height: 1.3;
	}

	.notify-preview {
		margin-top: 6rpx;
		font-size: 24rpx;
		color: #666;
		line-height: 1.3;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.notify-close {
		width: 48rpx;
		height: 48rpx;
		line-height: 44rpx;
		text-align: center;
		font-size: 34rpx;
		color: #aaa;
		flex-shrink: 0;
		margin-left: 12rpx;
	}
</style>
