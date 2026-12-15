<template>
	<view>
		<service-notify />
		<nav-bar title="首页">
			<store-switch @change="onStoreChange"></store-switch>
		</nav-bar>
		<view class="app">
			<u-swiper v-if="list.length" :list='list' :loading='false' height='340rpx' indicator
			indicatorActiveColor='#F79507' indicatorInactiveColor='#fff' indicatorMode='line'
			@click="onBannerClick"></u-swiper>
		<view class="icons">
			<u-icon :label="res.name" labelPos='bottom' labelSize="24rpx" width='40' height='40' space='20rpx' @click="onNavClick(res)"
				:name="navIcon(res)" v-for="(res,i) in menus" :key="i"></u-icon>
		</view>
		<!-- <u-notice-bar bgColor='#F7F8FA' color='#333' text="测试公告信息测试公告信息测试公告信息测试公告信息测试公告信息"></u-notice-bar> -->
		<view class="goods-wrap">
			<goods :list='products' @norms="norms"></goods>
		</view>
		<u-back-top :scroll-top="0" top="600"></u-back-top>
		<norms :pid='pid' @close='normsClose'></norms>
		
			<u-back-top :scroll-top="scrollTop"></u-back-top>
		</view>
	</view>

</template>

<script>
	import Goods from '@/components/Goods.vue'
	import Norms from '@/components/Norms.vue'
	import StoreSwitch from '@/components/StoreSwitch.vue'
	import NavBar from '@/components/NavBar.vue'
	export default {
		components: {
			Goods,Norms,StoreSwitch,NavBar
		},
		data() {
			return {
				pid:0,
				scrollTop:0,
				list: [],
				banners: [],
				menus: [{
						name: '鲜花花礼',
						icon: 'xhhl',
						click: '',id:1
					},
					{
						name: '求婚示爱',
						icon: 'qhsa',
						click: '',id:2
					},
					{
						name: '开业贺礼',
						icon: 'kyhl',
						click: '',id:3
					},
					{
						name: '绿植盆栽',
						icon: 'lzpz',
						click: '',id:4
					},
					{
						name: '创意花束',
						icon: 'cyhs',
						click: '',id:5
					},
					{
						name: '花艺沙龙',
						icon: 'hysl',
						click: '',id:6
					},
					{
						name: '居家瓶插',
						icon: 'jlch',
						click: '',id:7
					},
					{
						name: '更多商品',
						icon: 'more',
						click: '',id:0
					},
				],
				products: [

				]
			}
		},
		onLoad() {
			this.init()
		},
		onPullDownRefresh() {
			this.init().then(() => {
				uni.stopPullDownRefresh()
			}).catch(() => {
				uni.stopPullDownRefresh()
			})
		},
		
		onPageScroll(e) {
		  this.scrollTop = e.scrollTop;
		},
		
		methods: {
			onStoreChange(store){
				// 切换门店后如有门店维度的数据，可在这里重新拉取
				this.init()
			},
			init() {
				const tasks = []
				tasks.push(this.webapi.post("product/list").then(res => {
					if (res && res.list) this.products = res.list.data
				}))
				tasks.push(this.webapi.get("setting/banners").then(res => {
					if (res.code !== 0 || !res.data || !res.data.banners) return
					this.banners = res.data.banners
					this.list = this.banners.map(item => item.image).filter(Boolean)
				}))
				tasks.push(this.webapi.get("setting/navs").then(res => {
					if (res.code !== 0 || !res.data || !res.data.navs) return
					const navs = res.data.navs.slice().sort((a, b) => (a.sort || 0) - (b.sort || 0))
					this.menus = navs.map(item => ({
						id: item.id,
						name: item.name,
						icon: item.icon,
						link_type: item.link_type,
						link_value: item.link_value
					}))
				}))
				return Promise.all(tasks)
			},
			norms(pid){
				this.pid=pid;
			},
			normsClose(){
				this.pid=0
			},
			navIcon(item){
				const icon = item.icon || ''
				// 分类图标由后台返回 CDN 地址
				if (/^(https?:)?\/\//.test(icon) || icon.indexOf('/') === 0) return icon
				return 'grid'
			},
			onNavClick(item){
				if (item.link_type || item.link_value) return this.openLink(item.link_type, item.link_value)
				// 兼容旧数据：nav 的 id 即分类 id
				if (item.id > 0) {
					uni.setStorageSync('uni.categoryid', item.id)
					uni.switchTab({ url: '/pages/product/type' })
				}
			},
			onBannerClick(index){
				const banner = this.banners[index]
				if (banner) this.openLink(banner.link_type, banner.link_value)
			},
			openLink(linkType, linkValue){
				if (!linkValue) return
				const type = String(linkType || '').toLowerCase()
				if (type === 'category') {
					uni.setStorageSync('uni.categoryid', Number(linkValue))
					uni.switchTab({ url: '/pages/product/type' })
					return
				}
				const url = String(linkValue)
				if (url.indexOf('/pages/') !== 0) {
					// 小程序内不能直接打开外链，复制链接兜底
					uni.setClipboardData({ data: url })
					return
				}
				const path = url.split('?')[0]
				const tabPages = ['/pages/index', '/pages/product/type', '/pages/user/cart', '/pages/user/index']
				if (tabPages.indexOf(path) > -1) {
					uni.switchTab({ url: path })
				} else {
					uni.navigateTo({ url })
				}
			},
			totype(categoryid){
				if(categoryid>0){
					uni.setStorageSync('uni.categoryid',categoryid);
					uni.switchTab({
						url:'/pages/product/type'
					})
				}
			}
		},
		onReachBottom() {
			console.log('onReachBottom')
		}
	}
</script>

<style lang="scss">
	.top {
		display: flex;
		padding-bottom: 20rpx;
		justify-content: space-around;

	}

	.icons {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-start;
		margin-top: 24rpx;
		padding: 32rpx 0 0 0;
		background-color: #fff;
		border-radius: 20rpx;

		.u-icon {
			cursor: pointer;
			width: 25%;
			margin-bottom: 32rpx;
		}
	}

	.goods-wrap {
		margin-top: 24rpx;
	}
</style>