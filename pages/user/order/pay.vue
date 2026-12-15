<template>
	<view class="pay-page">
		<view class="pay-card">
			<view class="pay-label">订单支付</view>
			<view class="pay-price"><text class="pay-unit">￥</text>{{ pay_price }}</view>
			<view class="pay-expire" v-if="payendText || countdown">
				<view class="expire-line" v-if="countdown">
					<u-icon name="clock" size="13" color="#FF8A00"></u-icon>
					<text class="expire-label">{{ countdown === '已超时' ? '订单已超时' : '支付剩余时间' }}</text>
					<text :class="['countdown', countdown === '已超时' ? 'expired' : '']">{{ countdown }}</text>
				</view>
				<view class="expire-sub" v-if="payendText">
					{{ countdown === '已超时' ? '订单已关闭' : '订单将于 ' + payendText + ' 自动关闭' }}
				</view>
			</view>
		</view>

		<view class="card">
			<view class="section-title">支付方式</view>
			<view class="row" @click="setPayWay(1)">
				<view class="row-left">
					<image class="wx-icon" src="../../../static/img/wx_pay.png"></image>
					<view>
						<view class="row-title">微信支付</view>
						<view class="row-sub">推荐使用微信支付</view>
					</view>
				</view>
				<u-icon :name="pay_way == 1 ? 'checkmark-circle-fill' : 'checkmark-circle'"
					:color="pay_way == 1 ? '#63be72' : '#ccc'" size="22"></u-icon>
			</view>

			<block v-if="balance > 0">
				<view class="divider"></view>
				<view class="row" @click="setPayWay(2)">
					<view class="row-left">
						<image class="wx-icon" src="../../../static/images/icon/gold.png"></image>
						<view>
							<view class="row-title">余额支付</view>
							<view class="row-sub">当前余额 ￥{{ Number(balance).toFixed(2) }}</view>
						</view>
					</view>
					<u-icon :name="pay_way == 2 ? 'checkmark-circle-fill' : 'checkmark-circle'"
						:color="pay_way == 2 ? '#63be72' : '#ccc'" size="22"></u-icon>
				</view>
			</block>

		</view>

		<view class="btm-box">
			<view class="btm-left">
				<text class="btm-label">应付</text>
				<text class="btm-amount">￥{{ payable.toFixed(2) }}</text>
			</view>
			<view class="btm-btn" @click="doPay">确认付款</view>
		</view>

		<u-modal :show="pwd_show" negativeTop="170" :showConfirmButton="false" title="请输入支付密码" :closeOnClickOverlay="true" @close="closePwd" :zoom="false">
			<view class="pass-box">
				<view><u-code-input v-model="pay_pass" :maxlength="6" dot @end="cashPay" :focus="true" @change="changePass"></u-code-input></view>
				<u-button :customStyle="cussty2" @click="doCashPay">确认</u-button>
			</view>
		</u-modal>
	</view>
</template>

<script>
	import { toast } from '../../../common/js/function'

	export default {
		data() {
			return {
				cussty2: {
					background: "#FF6E6E",
					color: "#fff",
					borderRadius: "50rpx",
					width: "280rpx",
					height: "60rpx",
					marginTop: "50rpx"
				},
				pwd_show: false,
				pay_price: 0,
				pay_end: 0,
				payendText: '',
				countdown: '',
				expireTimer: null,
				oid: "",
				pay_way: 1,
				pay_pass: "",
				is_pay: 0,
				balance: 0
			}
		},
		computed: {
			payable() {
				return Math.max(0, Number(this.pay_price || 0))
			}
		},
		onShow() {
			if (this.is_pay == 1) {
				toast("订单已完成支付")
				setTimeout(() => {
					uni.reLaunch({
						url: '/pages/user/order/index?status=待发货'
					})
				}, 800)
			}
		},
		onLoad(e) {
			this.oid = e.oid
			this.pay_end = Number(e.payend) || 0
			this.payendText = e.payendtext ? decodeURIComponent(e.payendtext) : ''
			this.pay_price = e.price || 0
			this.loadBalance()
			if (this.pay_end) this.startCountdown()
		},
		onUnload() {
			if (this.expireTimer) {
				clearInterval(this.expireTimer)
				this.expireTimer = null
			}
		},
		methods: {
			pad(n) {
				return ('0' + n).slice(-2)
			},
			loadBalance() {
				this.webapi.get('member/info').then(res => {
					if (res.code === 0 && res.data) {
						this.balance = Number(res.data.balance || 0)
						// 余额足以覆盖订单金额时，默认选择余额支付
						if (this.balance > 0 && this.balance >= Number(this.pay_price || 0)) {
							this.pay_way = 2
						}
					}
				})
			},
			startCountdown() {
				const tick = () => {
					const left = this.pay_end - Math.floor(Date.now() / 1000)
					if (left <= 0) {
						this.countdown = '已超时'
						if (this.expireTimer) {
							clearInterval(this.expireTimer)
							this.expireTimer = null
						}
						return
					}
					const h = Math.floor(left / 3600)
					const m = Math.floor((left % 3600) / 60)
					const s = left % 60
					this.countdown = (h > 0 ? h + ':' : '') + this.pad(m) + ':' + this.pad(s)
				}
				tick()
				this.expireTimer = setInterval(tick, 1000)
			},
			cashPay(e) {

			},
			changePass(e) {
				this.pay_pass = e
			},
			closePwd() {
				this.pwd_show = false
			},
			doCashPay() {

			},
			setPayWay(tp) {
				this.pay_way = tp
			},
			async doPay() {
				if (this.countdown === '已超时') {
					toast('订单支付已超时，请重新下单')
					return
				}

				uni.showLoading()
				let res
				if (this.pay_way == 2) {
					// 指定余额支付
					res = await this.webapi.post('payment/pay', { oid: this.oid, channel: 'balance' })
					uni.hideLoading()
					if (res.code != 0) {
						return toast(res.message || res.errmsg || '支付失败')
					}
					if (res.data && res.data.paid) {
						return this.paySuccess()
					}
					return toast('支付失败')
				}

				res = await this.webapi.post('payment/pay', {
					oid: this.oid,
					channel: 'MP-WEIXIN'
				})
				if (res.code != 0) {
					uni.hideLoading()
					return toast(res.message || res.errmsg)
				}
				const data = res.data || {}
				if (data.paid === true) {
					uni.hideLoading()
					return this.paySuccess()
				}
				this.wx_mp_pay(data)
			},
			paySuccess() {
				uni.hideLoading()
				this.is_pay = 1
				toast('支付成功')
				setTimeout(() => {
					uni.reLaunch({
						url: '/pages/user/order/index?status=待发货'
					})
				}, 1200)
			},
			wx_mp_h5_pay(data) {
				wx.config({
					debug: true,
					appId: data.appId,
					timestamp: data.timeStamp,
					nonceStr: data.nonceStr,
					signature: data.paySign,
					jsApiList: ['chooseWXPay']
				})

				wx.ready(function() {
					wx.chooseWXPay({
						timestamp: data.timeStamp,
						nonceStr: data.nonceStr,
						package: data.package,
						signType: data.signType,
						paySign: data.paySign,
						success: function() {
							uni.showToast({ title: '支付成功' });
						},
						cancel: function() {
							uni.showToast({ title: '取消支付', icon: 'none' });
						},
						fail: function() {
							uni.showToast({ title: '支付失败', icon: 'none' });
						}
					})
				})
			},
			wx_mp_pay(data) {
				uni.hideLoading()
				uni.requestPayment({
					provider: 'wxpay',
					timeStamp: data.timeStamp,
					nonceStr: data.nonceStr,
					package: data.package,
					signType: data.signType,
					paySign: data.paySign,
					success: () => {
						this.paySuccess()
					},
					fail: (res) => {
						console.log(res)
						toast('支付失败')
					}
				});
			}
		}
	}
</script>

<style>
	page {
		background: #F7F8FA;
	}

	.pay-page {
		padding: 24rpx 24rpx 200rpx;
	}

	.pay-card {
		background: #fff;
		border-radius: 24rpx;
		padding: 56rpx 0;
		text-align: center;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, .03);
	}

	.pay-label {
		font-size: 26rpx;
		color: #999;
		letter-spacing: 2rpx;
	}

	.pay-price {
		margin-top: 16rpx;
		font-weight: 700;
		color: #FF4746;
		font-size: 68rpx;
	}

	.pay-unit {
		font-size: 34rpx;
		margin-right: 4rpx;
	}

	.pay-expire {
		margin-top: 20rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.expire-line {
		display: inline-flex;
		align-items: center;
		background: #FFF6E5;
		border-radius: 30rpx;
		padding: 8rpx 20rpx;
	}

	.expire-label {
		font-size: 22rpx;
		color: #FF8A00;
		margin: 0 8rpx 0 6rpx;
	}

	.countdown {
		font-size: 26rpx;
		font-weight: 600;
		color: #FF8A00;
	}

	.countdown.expired {
		color: #e54d42;
	}

	.expire-sub {
		margin-top: 8rpx;
		font-size: 22rpx;
		color: #999;
	}

	.card {
		background: #fff;
		border-radius: 24rpx;
		padding: 8rpx 30rpx 20rpx;
		margin-top: 24rpx;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, .03);
	}

	.section-title {
		font-size: 28rpx;
		font-weight: 600;
		color: #333;
		padding: 24rpx 0 8rpx;
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 24rpx 0;
	}

	.row-left {
		display: flex;
		align-items: center;
	}

	.wx-icon {
		width: 56rpx;
		height: 56rpx;
		margin-right: 20rpx;
	}

	.row-title {
		font-size: 30rpx;
		color: #333;
	}

	.row-sub {
		font-size: 22rpx;
		color: #999;
		margin-top: 6rpx;
	}

	.divider {
		height: 1rpx;
		background: #f5f5f5;
	}

	.btm-box {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: #fff;
		padding: 20rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
		box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, .06);
		z-index: 100;
	}

	.btm-left {
		display: flex;
		align-items: baseline;
	}

	.btm-label {
		font-size: 26rpx;
		color: #666;
		margin-right: 8rpx;
	}

	.btm-amount {
		color: #FF4746;
		font-size: 40rpx;
		font-weight: 600;
	}

	.btm-btn {
		background: linear-gradient(90deg, #63be72, #4caf5d);
		height: 80rpx;
		line-height: 80rpx;
		padding: 0 56rpx;
		border-radius: 40rpx;
		color: #fff;
		font-size: 30rpx;
		font-weight: 600;
		box-shadow: 0 6rpx 16rpx rgba(99, 190, 114, .35);
	}

	.pass-box {
		display: flex;
		flex-direction: column;
		align-items: center;
	}
</style>
