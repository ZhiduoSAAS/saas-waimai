<template>
	<view class="page">
		<service-notify />
		<view class="balance-card">
			<view class="label">我的余额</view>
			<view class="num">￥{{ info.balance || '0.00' }}</view>
			<view class="recharge-btn" @click="goRecharge">去充值</view>
		</view>

		<view class="section-title">余额明细</view>
		<view v-for="item in logs" :key="item.id" class="log">
			<view class="left">
				<view class="remark">{{ item.remark }}</view>
				<view class="time">{{ item.created_at }}</view>
			</view>
			<view :class="['amount', Number(item.amount) >= 0 ? 'plus' : 'minus']">{{ item.amount }}</view>
		</view>
		<u-empty v-if="logs.length === 0" text="暂无余额记录" mode="list"></u-empty>
	</view>
</template>

<script>
	export default {
		data() {
			return {
				info: {},
				logs: []
			}
		},
		onLoad() {
			this.load()
		},
		methods: {
			async load() {
				const info = await this.webapi.get('member/info')
				if (info.code === 0) this.info = info.data || {}
				const res = await this.webapi.get('balance/logs')
				if (res.code === 0) this.logs = res.data.list || []
			},
			goRecharge() {
				uni.navigateTo({ url: '/pages/user/property/recharge' })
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

	.balance-card {
		position: relative;
		background: linear-gradient(135deg, #63be72, #4caf5d);
		border-radius: 20rpx;
		padding: 36rpx 32rpx;
		color: #fff;

		.label {
			font-size: 26rpx;
			opacity: .9;
		}

		.num {
			font-size: 56rpx;
			font-weight: 600;
			margin-top: 12rpx;
		}

		.recharge-btn {
			position: absolute;
			right: 32rpx;
			top: 50%;
			transform: translateY(-50%);
			padding: 12rpx 28rpx;
			border: 1rpx solid rgba(255, 255, 255, .8);
			border-radius: 30rpx;
			font-size: 24rpx;
		}
	}

	.section-title {
		margin: 28rpx 8rpx 12rpx;
		color: #666;
		font-size: 26rpx;
	}

	.log {
		background: #fff;
		border-radius: 16rpx;
		padding: 24rpx;
		margin-bottom: 16rpx;
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 28rpx;

		.remark {
			color: #333;
		}

		.time {
			color: #999;
			font-size: 22rpx;
			margin-top: 8rpx;
		}

		.amount {
			font-size: 32rpx;
			font-weight: 600;
		}

		.plus {
			color: #63be72;
		}

		.minus {
			color: #e54d42;
		}
	}
</style>
