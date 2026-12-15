<template>
	<view class="page">
		<service-notify />
		<!-- 邀请卡片 -->
		<view class="hero">
			<view class="hero-circle c1"></view>
			<view class="hero-circle c2"></view>
			<view class="hero-title">邀请好友</view>
			<view class="hero-sub">邀请好友一起选花，共享美好时刻</view>
			<view class="hero-sub" v-if="rewardText">{{ rewardText }}（返现余额仅可用于消费，提现请联系客服）</view>
			<button class="share-btn" open-type="share" hover-class="none">
				<u-icon name="weixin-fill" size="20" color="#63be72"></u-icon>
				<text>立即邀请好友</text>
			</button>
		</view>

		<!-- 邀请码 -->
		<view class="card code-card">
			<view class="code-label">我的邀请码</view>
			<view class="code-row">
				<text class="code">{{ inviteCode }}</text>
				<view class="copy-btn" @click="copyCode">复制</view>
			</view>
			<view class="code-tip">好友注册时填写邀请码，即可完成绑定</view>
		</view>

		<!-- 邀请记录 -->
		<view class="card record-card">
			<view class="record-head">
				<text class="record-title">邀请记录</text>
				<text class="record-count">共 {{ records.length }} 人</text>
			</view>

			<view v-if="records.length">
				<view class="record-item" v-for="(item, i) in records" :key="i">
					<image class="avatar" :src="item.avatar || brand.logo" mode="aspectFill"></image>
					<view class="record-info">
						<view class="nick">{{ item.nickname }}</view>
						<view class="time">{{ item.time }}</view>
					</view>
					<view class="status" :class="{ done: item.status === '已下单' }">{{ item.status }}</view>
				</view>
			</view>

			<view v-else class="empty">
				<u-icon name="gift" size="56" color="#ddd"></u-icon>
				<view class="empty-text">还没有邀请记录</view>
				<view class="empty-tip">快去邀请好友吧</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { cachedBrand, loadBrand, shareRewardText } from '../../../common/js/brand.js'

	export default {
		data() {
			return {
				inviteCode: '',
				records: [],
				brand: cachedBrand()
			}
		},
		computed: {
			rewardText() {
				return shareRewardText(this.brand)
			}
		},
		onLoad() {
			loadBrand().then(brand => {
				this.brand = brand
			})
			this.load()
		},
		methods: {
			load() {
				this.webapi.get('user/invite').then(res => {
					if(res.code !== 0 || !res.data) return
					this.inviteCode = res.data.code || ''
					this.records = res.data.records || []
					if(this.inviteCode) uni.setStorageSync('uni.inviteCode', this.inviteCode)
				})
			},
			copyCode() {
				if(!this.inviteCode) return
				uni.setClipboardData({
					data: this.inviteCode,
					success: () => {
						uni.showToast({ title: '邀请码已复制', icon: 'none' })
					}
				})
			}
		},
		onShareAppMessage() {
			return {
				title: '邀请你一起选花，共享美好时刻',
				path: '/pages/index?invite=' + this.inviteCode,
				imageUrl: this.brand.logo
			}
		},
		onShareTimeline() {
			return {
				title: '邀请你一起选花，共享美好时刻',
				query: 'invite=' + this.inviteCode,
				imageUrl: this.brand.logo
			}
		}
	}
</script>

<style lang="scss">
	page {
		background: #F7F8FA;
	}

	.page {
		padding: 24rpx;
		min-height: 100vh;
	}

	.hero {
		position: relative;
		overflow: hidden;
		background: linear-gradient(135deg, #6fd07f, #4caf5d);
		border-radius: 24rpx;
		padding: 44rpx 36rpx 40rpx;
		color: #fff;

		.hero-circle {
			position: absolute;
			border-radius: 50%;
			background: rgba(255, 255, 255, .12);

			&.c1 {
				width: 220rpx;
				height: 220rpx;
				right: -60rpx;
				top: -70rpx;
			}

			&.c2 {
				width: 140rpx;
				height: 140rpx;
				right: 90rpx;
				bottom: -80rpx;
			}
		}

		.hero-title {
			position: relative;
			font-size: 46rpx;
			font-weight: 600;
			letter-spacing: 2rpx;
		}

		.hero-sub {
			position: relative;
			font-size: 26rpx;
			opacity: .9;
			margin-top: 14rpx;
		}

		.share-btn {
			position: relative;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			margin-top: 40rpx;
			padding: 0 40rpx;
			height: 76rpx;
			line-height: 76rpx;
			border-radius: 38rpx;
			background: #fff;
			color: #4caf5d;
			font-size: 28rpx;
			font-weight: 600;

			&::after {
				border: none;
			}

			text {
				margin-left: 10rpx;
			}
		}
	}

	.card {
		background: #fff;
		border-radius: 20rpx;
		padding: 30rpx;
		margin-top: 24rpx;
	}

	.code-card {
		.code-label {
			color: #666;
			font-size: 26rpx;
		}

		.code-row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-top: 16rpx;
		}

		.code {
			font-size: 52rpx;
			font-weight: 600;
			color: #333;
			letter-spacing: 8rpx;
		}

		.copy-btn {
			padding: 10rpx 28rpx;
			border-radius: 30rpx;
			background: #EAF7EC;
			color: #4caf5d;
			font-size: 24rpx;
		}

		.code-tip {
			margin-top: 18rpx;
			font-size: 22rpx;
			color: #999;
		}
	}

	.record-card {
		padding-bottom: 10rpx;

		.record-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding-bottom: 20rpx;
			border-bottom: 1rpx solid #f5f5f5;
		}

		.record-title {
			font-size: 30rpx;
			font-weight: 600;
			color: #333;
		}

		.record-count {
			font-size: 24rpx;
			color: #999;
		}

		.record-item {
			display: flex;
			align-items: center;
			padding: 24rpx 0;
			border-bottom: 1rpx solid #f7f7f7;

			&:last-child {
				border-bottom: none;
			}
		}

		.avatar {
			width: 80rpx;
			height: 80rpx;
			border-radius: 50%;
			flex-shrink: 0;
			background: #f2f2f2;
		}

		.record-info {
			flex: 1;
			min-width: 0;
			margin-left: 20rpx;

			.nick {
				font-size: 28rpx;
				color: #333;
			}

			.time {
				font-size: 22rpx;
				color: #999;
				margin-top: 8rpx;
			}
		}

		.status {
			font-size: 24rpx;
			color: #999;
			flex-shrink: 0;

			&.done {
				color: #FF6B35;
			}
		}

		.empty {
			padding: 60rpx 0 50rpx;
			text-align: center;

			.empty-text {
				font-size: 28rpx;
				color: #999;
				margin-top: 16rpx;
			}

			.empty-tip {
				font-size: 22rpx;
				color: #ccc;
				margin-top: 8rpx;
			}
		}
	}
</style>
