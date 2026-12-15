<template>
	<view class="page">
		<service-notify />
		<view class="balance-card">
			<view class="label">我的积分</view>
			<view class="num">{{ info.points || 0 }}</view>
		</view>

		<view class="section-title">积分明细</view>
		<view v-for="item in logs" :key="item.id" class="log">
			<view class="left">
				<view class="remark">{{ item.remark }}</view>
				<view class="time">{{ item.created_at }}</view>
			</view>
			<view :class="['amount', Number(item.amount) >= 0 ? 'plus' : 'minus']">{{ item.amount }}</view>
		</view>
		<u-empty v-if="logs.length === 0" text="暂无积分记录" mode="list"></u-empty>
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
				const res = await this.webapi.get('points/logs')
				if (res.code === 0) this.logs = res.data.list || []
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
