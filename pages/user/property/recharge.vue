<template>
	<view class="page">
		<service-notify />
		<view class="balance-card">
			<view class="label">当前余额</view>
			<view class="num">￥{{ info.balance || '0.00' }}</view>
		</view>

		<view class="card">
			<view class="label">充值金额（元）</view>
			<u-input v-model="amount" type="number" placeholder="请输入充值金额" border="bottom"></u-input>
			<u-button color="#63be72" :customStyle="{marginTop:'40rpx'}" @click="recharge">立即充值</u-button>
		</view>
	</view>
</template>

<script>
	export default {
		data() {
			return {
				info: {},
				amount: ''
			}
		},
		onLoad() {
			this.load()
		},
		methods: {
			async load() {
				const info = await this.webapi.get('member/info')
				if (info.code === 0) this.info = info.data || {}
			},
			async recharge() {
				const amount = Number(this.amount)
				if (!amount || amount <= 0) {
					uni.showToast({ title: '请输入充值金额', icon: 'none' })
					return
				}
				const result = await this.webapi.post('balance/recharge', { amount })
				if (result.code !== 0) {
					uni.showToast({ title: result.msg || '充值失败', icon: 'none' })
					return
				}
				const data = result.data || {}
				uni.requestPayment({
					provider: 'wxpay',
					timeStamp: data.timeStamp,
					nonceStr: data.nonceStr,
					package: data.package,
					signType: data.signType,
					paySign: data.paySign,
					success: () => {
						uni.showToast({ title: '充值成功', icon: 'none' })
						this.amount = ''
						this.load()
					},
					fail: () => uni.showToast({ title: '充值未完成', icon: 'none' })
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

	.card {
		background: #fff;
		border-radius: 20rpx;
		padding: 30rpx;
		margin-top: 24rpx;

		.label {
			color: #666;
			font-size: 26rpx;
			margin-bottom: 16rpx;
		}
	}
</style>
