<template>
	<view class="page">
		<service-notify />
		<view class="balance-card">
			<view class="label">可用优惠券</view>
			<view class="num">{{ coupons.length }}</view>
		</view>

		<view class="section-title">我的优惠券</view>
		<view v-for="item in coupons" :key="item.id" class="coupon">
			<view class="coupon-value">￥{{ item.value }}</view>
			<view class="coupon-info">
				<view class="name">{{ item.name }}</view>
				<view class="muted">满 {{ item.min_amount }} 可用</view>
				<view class="muted" v-if="item.expire_at">{{ item.expire_at }} 到期</view>
			</view>
		</view>
		<u-empty v-if="coupons.length === 0" text="暂无优惠券" mode="list"></u-empty>
	</view>
</template>

<script>
	export default {
		data() {
			return {
				coupons: []
			}
		},
		onLoad() {
			this.load()
		},
		methods: {
			async load() {
				const res = await this.webapi.get('coupon/list')
				if (res.code === 0) this.coupons = res.data.list || []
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

	.coupon {
		background: #fff;
		border-radius: 16rpx;
		padding: 24rpx;
		margin-bottom: 16rpx;
		display: flex;
		align-items: center;

		.coupon-value {
			width: 160rpx;
			text-align: center;
			color: #63be72;
			font-size: 36rpx;
			font-weight: 600;
		}

		.coupon-info {
			flex: 1;
			min-width: 0;

			.name {
				font-size: 28rpx;
				color: #333;
			}
		}

		.muted {
			color: #999;
			font-size: 22rpx;
			margin-top: 4rpx;
		}
	}
</style>
