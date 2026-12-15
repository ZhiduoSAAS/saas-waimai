<template>
	<view class="app user">
		<view class="loginok" v-if="islogin">
			<image :src="profile.avatar || brand.logo" mode=""></image>
			<view class="user-info">
				<view class="nick">{{profile.nickname}}</view>
				<view class="phone-row">
					<text v-if="profile.mobile">{{profile.mobile}}</text>
					<button v-else class="bind-phone" open-type="getPhoneNumber" hover-class="none" @getphonenumber="onGetPhoneNumber">绑定手机号</button>
					<text class="sep" v-if="needProfile">|</text>
					<view class="bind-phone" v-if="needProfile" @click="getProfileInfo">获取昵称头像</view>
				</view>
			</view>
		</view>
		<view v-else class="loginok" @click="toLogin">
			<image :src="brand.logo" mode=""></image>
			<view class="nick">请先登录</view>
		</view>
		<view class="property bgfff">
			<view v-for="(p,i) in property" @click="to(p.page,true)" :key="i" class="box">
				<label>{{p.value}}</label>
				<span>{{p.name}}</span>
			</view>
		</view>
		<view class="order bgfff">
			<view class="title">
				<label>我的订单</label>
				<view style="display: flex;align-items: center;color: #888;width: 100rpx;cursor: pointer" @click="to('./order/index',true)">更多<u-icon name="arrow-right" color="#888" size="14"></u-icon></view>
			</view>
			<view class="icons">
				<u-icon :label="res" labelPos='bottom'  @click="to('./order/index?status='+res,true)" labelSize="24rpx" width='30' height='30' space='20rpx'
					:name="'/static/images/orders/'+i+'.png?'" v-for="(res,i) in orders" :key="i"></u-icon>
			</view>
		</view>
		<view class="tools bgfff">
			<view class="tool-item" v-for="(res,i) in user" :key="i" @click="toUserPage(res)">
				<view class="tool-icon" :style="{ background: res.bg }">
					<u-icon :name="res.icon" :color="res.color" size="19"></u-icon>
				</view>
				<text class="tool-name">{{res.name}}</text>
				<u-icon name="arrow-right" size="14" color="#bbb"></u-icon>
			</view>
		</view>
		<view class="env bgfff" v-if="showEnvSwitch">
			<view class="title">
				<label>接口环境</label>
				<span class="tip">仅开发调试可见，打包上传固定正式环境</span>
			</view>
			<view class="env-list">
				<view v-for="(item, key) in envOptions" :key="key" class="env-item" :class="{ active: env === key }" @click="switchEnv(key)">
					<view class="dot"></view>
					<view class="env-name">{{ item.label }}</view>
					<view class="env-host">{{ item.apiBase }}</view>
				</view>
			</view>
		</view>
		<goodslike ></goodslike>
		<goods :list='products' @norms="norms"></goods>
		<norms :pid='pid' @close='normsClose'></norms>
		
		<u-back-top :scroll-top="scrollTop"></u-back-top>
	</view>
</template>

<script>
	import Goods from '@/components/Goods.vue'
	import Norms from '@/components/Norms.vue'
	import goodslike from '@/components/Goodslike.vue'
	import { API_ENVIRONMENTS, getApiEnv, setApiEnv, clearEnvStorage, isReleaseBuild } from '@/common/js/tenant.config.js'
	import { showServiceSheet } from '@/common/js/service.js'
	import { cachedBrand, loadBrand } from '@/common/js/brand.js'
	export default {
		components: {
			Goods,Norms,goodslike
		},
		data() {
			return {
				brand: cachedBrand(),
				islogin:false,
				products:[],pid:0,
				property: [
					{name:'余额',value:0,'page':'/pages/user/property/recharge'},
					{name:'积分',value:0,'page':'/pages/user/property/points'},
					{name:'优惠券',value:0,'page':'/pages/user/property/coupons'}
				],
				orders:['待付款','待发货','配送中','已完成','售后'],
				user:[
					// {name:'视频转区',icon:'video','page':''},
					{name:'我的发票',icon:'file-text','color':'#5B8FF9','bg':'#EFF5FF','page':'tools/fapiao','auth':true},
					{name:'邀请好友',icon:'plus-people-fill','color':'#63be72','bg':'#EAF7EC','page':'invite/index','auth':true},
					{name:'联系客服',icon:'kefu-ermai','color':'#FF8C42','bg':'#FFF3E8','page':'service'},
					{name:'关于我们',icon:'info-circle','color':'#909399','bg':'#F4F5F7','page':'about/index'}],
				scrollTop:0,

				// 环境切换（发行构建下隐藏，且强制正式环境）
				showEnvSwitch: !isReleaseBuild(),
				env: getApiEnv(),
				envOptions: API_ENVIRONMENTS,

				profile:{}
			}
		},
		onLoad() {
			this.init()
			loadBrand().then(brand => {
				this.brand = brand
			})
		},
		async onShow() {
			// 未登录时只展示“请先登录”，不发起需要登录的请求
			if(await this.chkLogin()){
				this.getInfo()
			}
		},
		
		onPageScroll(e) {
		  this.scrollTop = e.scrollTop;
		},
		
		
		computed: {
			needProfile() {
				const nick = (this.profile && this.profile.nickname) || ''
				const avatar = (this.profile && this.profile.avatar) || ''
				// 昵称或头像缺失时才显示获取入口；已有则隐藏
				return !nick || !avatar
			}
		},
		methods: {

			getInfo(){
				this.webapi.post("user/profile", {}, { silent: true }).then( (res) => {
					if(res.code === 4001){
						this.islogin = false
						this.profile = {}
						return
					}
					this.profile	=	res.data
					if(res.data && res.data.invite_code){
						uni.setStorageSync('uni.inviteCode', res.data.invite_code)
					}
					// 资产区只保留优惠券
					// 保留积分、余额、优惠券，去掉卡券
					const list = Array.isArray(res.data.property) ? res.data.property : []
					const pages = {
						'积分': '/pages/user/property/points',
						'余额': '/pages/user/property/recharge',
						'优惠券': '/pages/user/property/coupons'
					}
					this.property = ['余额', '积分', '优惠券'].map(name => {
						const item = list.find(p => p.name === name) || { name, value: 0 }
						return {
							name,
							value: item.value || 0,
							page: pages[name]
						}
					})
				})
			},
			// 微信手机号授权后绑定（action=set）
			onGetPhoneNumber(e){
				const detail = e.detail || {}
				if(detail.errMsg && detail.errMsg.indexOf('ok') === -1){
					return
				}
				if(!detail.code){
					uni.showToast({title:'未获取到手机号授权', icon:'none'})
					return
				}
				uni.showLoading({title:'绑定中...'})
				this.webapi.post('account/phone', {code: detail.code, action: 'set'}).then(res => {
					uni.hideLoading()
					if(res.code === 0 && res.data){
						const phone = typeof res.data === 'string'
							? res.data
							: (res.data.phone || res.data.mobile || '')
						if(phone){
							this.$set(this.profile, 'mobile', phone)
							uni.showToast({title:'绑定成功', icon:'none'})
							return
						}
					}
					uni.showToast({title: res.errmsg || res.msg || '绑定失败', icon:'none'})
				})
			},
			// 一键获取微信昵称、头像并保存
			getProfileInfo(){
				// #ifdef MP-WEIXIN
				uni.getUserProfile({
					desc: '用于完善会员资料',
					success: (res) => {
						const info = res.userInfo || {}
						this.saveProfile({ nickname: info.nickName, avatar: info.avatarUrl })
					},
					fail: () => {}
				})
				// #endif
				// #ifndef MP-WEIXIN
				uni.showToast({ title: '请在微信小程序中使用', icon: 'none' })
				// #endif
			},
			saveProfile(data){
				const payload = {
					nickname: (data && (data.nickname || data.nickName)) || '',
					avatar: (data && (data.avatar || data.avatarUrl)) || ''
				}
				if(!payload.nickname && !payload.avatar){
					uni.showToast({ title: '未获取到昵称或头像', icon: 'none' })
					return
				}
				uni.showLoading({ title: '保存中...' })
				this.webapi.post('user/profile-complete', payload).then(res => {
					uni.hideLoading()
					if(res.code === 0){
						if(payload.nickname) this.$set(this.profile, 'nickname', payload.nickname)
						if(payload.avatar) this.$set(this.profile, 'avatar', payload.avatar)
						uni.showToast({ title: '已更新', icon: 'none' })
						return
					}
					uni.showToast({ title: res.errmsg || res.msg || '保存失败', icon: 'none' })
				})
			},


			async chkLogin(){
				// 用户中心静默校验登录态，不强制跳转登录页
				this.islogin = await this.webapi.checkLogin(true)
				return this.islogin
			},
			init() {
				this.webapi.post("product/list").then(res => {
					this.products = res.list.data
				})
			},
			norms(pid){
				this.pid=pid;
			},
			normsClose(){
				this.pid=0
			},
			toLogin(){
				uni.navigateTo({url:'/pages/user/account/login'})
			},
			switchEnv(env){
				if(env === this.env) return false
				setApiEnv(env)
				this.env = env
				// 正式/测试环境登录态、品牌、门店等不通用，切换后清空本地缓存
				clearEnvStorage()
				this.islogin = false
				this.profile = {}
				uni.showToast({title:'已切换为' + API_ENVIRONMENTS[env].label, icon:'none'})
				setTimeout(() => {
					uni.reLaunch({url:'/pages/user/index'})
				}, 600)
			},
			toUserPage(item){
				if(!item.page) return false
				if(item.page === 'service'){
					showServiceSheet()
					return false
				}
				this.to('/pages/user/'+item.page, item.auth)
			},
			async to(url,islogin){
				if(!url) return false

				if(islogin && !await this.webapi.checkLogin(true)){
					// 未登录只提示，不强制跳转登录页
					uni.showToast({ title: '请先登录', icon: 'none' })
					return false
				}
				uni.navigateTo({
					url:url
				})
			}
		}
	}
</script>

<style lang="less">
		page{background: #F7F8FA;}
	.user{
		label{font-style: normal;}
		.bgfff{
			margin-top: 20rpx;
			background-color: #fff;
			border-radius: 20rpx;
			padding: 20rpx 0 0 0;
		}
		padding:20rpx;
		.loginok{
			display: flex;align-items: center;margin-bottom:30rpx;
			image{height:50px;width: 50px;border-radius: 50%;flex-shrink: 0;}
			.user-info{flex: 1;min-width: 0;}
			.nick{padding-left:30rpx;}
			.phone-row{
				padding-left: 30rpx;
				margin-top: 6rpx;
				font-size: 24rpx;
				color: #888;
				display: flex;
				align-items: center;
				.sep{
					margin: 0 12rpx;
					color: #ddd;
				}
				.bind-phone{
					display: inline-block;
					padding: 0;
					margin: 0;
					line-height: 1.4;
					font-size: 24rpx;
					color: #63be72;
					background: transparent;
					&::after{border: none;}
				}
			}
		}
		.property{display: flex;justify-content: space-between;text-align: center;justify-content: center;
			label,span{display: block;}
			.box{width:33.33%;}
			label{font-size: 40rpx;}
			span{padding:15rpx;font-size:26rpx;color: rgb(96, 98, 102);}
		}
		.order{
			.title{display: flex; justify-content: space-between;
			label{font-size:16px;font-weight: 600;padding:10rpx 20rpx;}
				view{display: flex;justify-content: center;align-items: center;font-size:26rpx;}
			}
		}
		.tools{
			display: flex;
			flex-wrap: wrap;
			padding: 10rpx 20rpx;

			.tool-item{
				width: 100%;
				display: flex;
				align-items: center;
				padding: 22rpx 10rpx;
				box-sizing: border-box;
				border-bottom: 1rpx solid #f5f5f5;

				&:last-child{
					border-bottom: none;
				}

				.tool-icon{
					width: 60rpx;
					height: 60rpx;
					margin-right: 20rpx;
					border-radius: 50%;
					flex-shrink: 0;
					display: flex;
					align-items: center;
					justify-content: center;
				}

				.tool-name{
					flex: 1;
					font-size: 28rpx;
					line-height: 1;
					color: #333;
				}
			}
		}
		.icons{
			display: flex;
			flex-wrap: wrap;
			justify-content: space-around;
			padding:20rpx 0 30rpx;
			.u-icon{
			width: 20%;
			cursor: pointer;
			margin-bottom:0
		}}
		.env{
			margin-top:20rpx;
			padding:24rpx 20rpx 28rpx;
			.title{
				display:flex;align-items:center;justify-content:space-between;
				label{font-size:28rpx;font-weight:600;}
				.tip{font-size:22rpx;color:#999;}
			}
			.env-list{display:flex;margin-top:20rpx;}
			.env-item{
				flex:1;border:2rpx solid #eee;border-radius:12rpx;padding:16rpx;margin-right:16rpx;
				&:last-child{margin-right:0;}
				.dot{width:28rpx;height:28rpx;border-radius:50%;border:2rpx solid #ccc;margin-bottom:10rpx;}
				.env-name{font-size:28rpx;}
				.env-host{font-size:20rpx;color:#999;margin-top:6rpx;word-break:break-all;}
				&.active{
					border-color:#FF4746;background:#FFF5F4;
					.dot{border-color:#FF4746;background:#FF4746;}
					.env-name{color:#FF4746;}
				}
			}
		}
	}
</style>
