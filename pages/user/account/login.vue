<template>
	<view class="content">
		<service-notify />
		<view class="logo">
			<image :src="brand.logo" mode=""></image>
		</view>
		<view class="login-btn">
			<!-- #ifdef MP-WEIXIN -->
			<u-button @click="login" iconColor='#fff' color='#000' icon="weixin-fill" text="微信一键登录"></u-button>
			<!-- #endif -->
			<!-- #ifdef H5 -->
			<u-button @click="testlogin" iconColor='#fff' color='#000' icon="weixin-fill" text="模拟登录"></u-button>
			<!-- #endif -->


		</view>
	</view>
</template>

<script>
	import { cachedBrand, loadBrand } from '../../../common/js/brand.js'
	import { startImSocket, stopImSocket } from '../../../common/js/service-im.js'

	export default {
		data() {
			return {
				data: {},
				invite: '',
				brand: cachedBrand()
			}
		},
		onLoad(options) {
			this.invite = (options && options.invite) || uni.getStorageSync('uni.pendingInvite') || ''
			loadBrand().then(brand => {
				this.brand = brand
			})
		},
		methods: {

			login() {
				let _this = this;
				uni.login({
					provider: 'weixin',
					success: function(loginRes) {
						console.log(loginRes)
						_this.mplogin(loginRes.code);
					}
				});
			},
			testlogin() {
				this.webapi.post("account/login", {
					action: 'dev-login'
				}).then((r) => {
					if (r.code == 0) {
						uni.showToast({
							title: r.msg || '登录成功',
							'icon': 'none'
						})
						uni.setStorageSync('uni.token', r.data.token)
						uni.removeStorageSync('uni.service.cursor')
						uni.setStorageSync('uni.login', true)
						stopImSocket()
						startImSocket()
						if(r.data.user && r.data.user.invite_code){
							uni.setStorageSync('uni.inviteCode', r.data.user.invite_code)
						}
						setTimeout(() => {
							uni.navigateBack({
								delta: 1
							})
						}, 1500)
					} else {
						uni.showToast({
							title: r.msg || '系统繁忙',
							'icon': 'none'
						})
					}
				})
			},
			mplogin(code) {
				this.webapi.post("account/login", {
					action: 'mp-login',
					code: code,
					invite: this.invite || ''
				}).then((r) => {
					if (r.code == 0) {
						uni.showToast({
							title: r.msg || '登录成功',
							'icon': 'none'
						})
						uni.setStorageSync('uni.token', r.data.token)
						uni.removeStorageSync('uni.service.cursor')
						uni.setStorageSync('uni.login',true)
						stopImSocket()
						startImSocket()
						if(r.data.user && r.data.user.invite_code){
							uni.setStorageSync('uni.inviteCode', r.data.user.invite_code)
						}
						uni.removeStorageSync('uni.pendingInvite')
						setTimeout(() => {
							uni.navigateBack({
								delta: 1
							})
						}, 1500)
					} else {
						uni.showToast({
							title: r.errmsg || '系统繁忙',
							'icon': 'none'
						})
					}
				})
			}
		}
	}
</script>

<style lang="less">
	.logo {
		text-align: center;
		padding-top: 100px;

		image {
			width: 140rpx;
			height: 140rpx;
			border-radius: 20rpx
		}
	}

	uni-button::after {
		border: none
	}

	.login-btn {
		width: 90%;
		margin: 100px auto 0;
	}
</style>