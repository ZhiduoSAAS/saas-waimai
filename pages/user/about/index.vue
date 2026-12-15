<template>
	<view class="page">
		<service-notify />
		<view class="brand">
			<image class="logo" :src="brand.logo" mode="aspectFill"></image>
			<view class="brand-name">{{ brand.name }}</view>
			<view class="version">版本 {{ version }}</view>
		</view>

		<view class="card" v-if="brand.about">
			<view class="card-title">关于我们</view>
			<view class="text">{{ brand.about }}</view>
		</view>

		<view class="card">
			<view class="card-title">联系我们</view>
			<view class="row" v-if="brand.service_phone" @click="callService">
				<text class="label">客服电话</text>
				<view class="right">
					<text class="phone">{{ brand.service_phone }}</text>
					<u-icon name="phone" size="15" color="#63be72"></u-icon>
				</view>
			</view>
			<view class="row" v-if="brand.company">
				<text class="label">公司名称</text>
				<text class="value">{{ brand.company }}</text>
			</view>
		</view>

		<view class="card">
			<view class="card-title">项目介绍</view>
			<view class="text">智朵外卖小程序是智朵 SaaS 提供的鲜花外卖解决方案，支持门店自动定位与切换、商品浏览与规格选择、购物车、外卖配送与到店自提、优惠券、在线支付、订单售后、电子发票与邀请返现等功能。</view>
			<view class="row link" @click="openProject">
				<text class="label">官网</text>
				<view class="right">
					<text class="url">https://www.zhiduo.net.cn/waimai</text>
					<text class="copy">复制</text>
				</view>
			</view>
		</view>

		<view class="footer">感谢您的信任与支持</view>
	</view>
</template>

<script>
	import { cachedBrand, loadBrand } from '../../../common/js/brand.js'

	const PROJECT_URL = 'https://www.zhiduo.net.cn/waimai'

	export default {
		data() {
			return {
				version: '1.0.0',
				brand: cachedBrand()
			}
		},
		onLoad() {
			loadBrand().then(brand => {
				this.brand = brand
			})
		},
		methods: {
			callService() {
				if(!this.brand.service_phone) return
				uni.makePhoneCall({
					phoneNumber: this.brand.service_phone,
					fail: () => {}
				})
			},
			openProject() {
				uni.setClipboardData({
					data: PROJECT_URL,
					success: () => {
						uni.showToast({ title: '项目介绍链接已复制', icon: 'none' })
					}
				})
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
		box-sizing: border-box;
	}

	.brand {
		padding: 60rpx 0 40rpx;
		text-align: center;

		.logo {
			width: 140rpx;
			height: 140rpx;
			border-radius: 28rpx;
		}

		.brand-name {
			margin-top: 22rpx;
			font-size: 34rpx;
			font-weight: 600;
			color: #333;
		}

		.version {
			margin-top: 10rpx;
			font-size: 24rpx;
			color: #999;
		}
	}

	.card {
		background: #fff;
		border-radius: 20rpx;
		padding: 28rpx;
		margin-bottom: 24rpx;

		.card-title {
			font-size: 28rpx;
			font-weight: 600;
			color: #333;
			margin-bottom: 16rpx;
		}

		.text {
			font-size: 26rpx;
			color: #666;
			line-height: 1.8;
		}

		.row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 18rpx 0;

			& + .row {
				border-top: 1rpx solid #f7f7f7;
			}

			.label {
				font-size: 26rpx;
				color: #999;
				flex-shrink: 0;
				margin-right: 20rpx;
			}

			.value {
				font-size: 26rpx;
				color: #333;
				text-align: right;
			}

			.right {
				display: flex;
				align-items: center;
			}

			.phone {
				font-size: 26rpx;
				color: #63be72;
				margin-right: 8rpx;
			}

			&.link {
				margin-top: 16rpx;
				border-top: 1rpx solid #f7f7f7;

				.right {
					flex: 1;
					justify-content: flex-end;
					min-width: 0;
				}

				.url {
					font-size: 22rpx;
					color: #63be72;
					word-break: break-all;
				}

				.copy {
					font-size: 24rpx;
					color: #63be72;
					margin-left: 16rpx;
					flex-shrink: 0;
				}
			}
		}
	}

	.footer {
		padding: 40rpx 0;
		text-align: center;
		font-size: 22rpx;
		color: #bbb;
	}
</style>
