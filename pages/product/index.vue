<template>
	<view>
		<service-notify />
		<view class="product">
			<u-swiper :list='data.images' height="400px" :loading='false' radius='0' indicator indicatorActiveColor='#F79507'
				indicatorInactiveColor='#fff' indicatorMode='line'></u-swiper>
			<view class="store-bar" v-if="store.name" @click="openStore">
				<view class="store-left">
					<u-icon name="home" size="16" color="#63be72"></u-icon>
					<text class="store-name">{{ store.name }}</text>
					<text class="store-address" v-if="store.address">{{ store.address }}</text>
				</view>
				<view class="store-switch">
					<text>切换门店</text>
					<u-icon name="arrow-right" size="13" color="#63be72"></u-icon>
				</view>
			</view>
			<view class="bgfff">
				<view class="price">
					<em>￥</em>
					<span>{{priceText}}</span>
					<del v-if="oldPriceText" style="font-size:22rpx;color:#999;margin-left:10rpx;text-decoration:line-through;">￥{{oldPriceText}}</del>
				</view>
				<view class="name">{{data.name}}</view>
				<view>已售：{{data.sales || 0}}</view>
			</view>
			<view class="bgfff">
				<view class="item">
					<view class="n">选择</view>
					<view>请选择规格</view>
				</view>
				<view class="item">
					<view class="n">活动</view>
					<view class="act"><u-tag text="送积分" plain size="mini" type="warning"></u-tag>
						<view class="d">购买赠送50积分</view>
					</view>
				</view>
				<view class="item" v-if="rewardText">
					<view class="n">分享</view>
					<view class="d">{{ rewardText }}</view>
				</view>
				<view class="item">
					<view class="n">配送</view>
					<view class="delivery-main">
						<view class="delivery-rule">{{ deliveryText }}</view>
						<view class="delivery-sub" v-if="minOrderText">{{ minOrderText }}</view>
					</view>
				</view>
			</view>
			<view class="bgfff">
				暂无评价
			</view>
			<view class="bgfff" v-if="descriptionImages.length">
				<view class="title">图文详情</view>
				<view>
					<u-image :src='img' v-for="(img,i) in descriptionImages" :key="i" width="100%" mode="widthFix"
						height="auto" :lazy-load="true">
						<template v-slot:loading>
							<u-loading-icon color="red"></u-loading-icon>
						</template>
					</u-image>
				</view>
			</view>
			<view>
				<goodslike ></goodslike>
			</view>
			<view class="goods-carts">
				<view class="entry" @click="showService">
					<u-icon name="chat" size="22" color="#555"></u-icon>
					<text>客服</text>
				</view>
				<view class="entry" @click="goCart">
					<view class="cart-icon">
						<u-icon name="shopping-cart" size="22" color="#555"></u-icon>
						<text class="badge" v-if="cartCount > 0">{{cartCount}}</text>
					</view>
					<text>购物车</text>
				</view>
				<button class="entry share-entry" open-type="share" hover-class="none">
					<u-icon name="share" size="22" color="#555"></u-icon>
					<text>分享</text>
				</button>
				<view class="actions">
					<view class="btn-cart" @click="openNorms('cart')">加入购物车</view>
					<view class="btn-buy" @click="openNorms('buy')">立即购买</view>
				</view>
			</view>
		</view>
		<div style="padding:10px;">
			<goods :list='products' @norms="norms"></goods>
		</div>
		<norms :pid='pid' :action='action' @close='normsClose'></norms>
		<view class="fbox"></view>
	</view>
	
</template>
<script>
	import Goods from '@/components/Goods.vue'
	import Norms from '@/components/Norms.vue'
	import goodslike from '@/components/Goodslike.vue'
	import { openOnlineService } from '@/common/js/service.js'
	import { cachedBrand, loadBrand, shareRewardText } from '@/common/js/brand.js'
	export default {
		components: {
			Norms,goodslike,Goods
		},
		data() {
			return {
				pid:0,id:0,islogin:false,products:[],
				action:'cart',
				list: [],
				body: '',
				cartCount:0,
				brand: cachedBrand(),
				inviteCode: uni.getStorageSync('uni.inviteCode') || '',
				store: uni.getStorageSync('uni.store') || {},
				deliveryRule: {},
				data:{description :''}
			}
		},
		onLoad(e) {
			if(e.pid){
				this.id= parseInt(e.pid)
			}
			if(e.invite){
				uni.setStorageSync('uni.pendingInvite', String(e.invite))
			}
			loadBrand().then(brand => {
				this.brand = brand
			})
			this.loadInviteCode()
			// 未选门店时先自动选择第一个门店，再按门店加载配送规则
			this.webapi.ensureStore().then(store => {
				if (store && !(this.store && this.store.store_id)) {
					this.store = store
				}
				this.loadDeliveryRule()
			})
			this.init();
			uni.$on('storeChanged', this.onStoreChanged)
		},
		onUnload() {
			uni.$off('storeChanged', this.onStoreChanged)
		},
		onShareAppMessage() {
			const images = (this.data && this.data.images) || []
			const invite = this.inviteCode || uni.getStorageSync('uni.inviteCode') || ''
			const name = (this.data && this.data.name) || '好物分享'
			return {
				title: this.rewardText ? this.rewardText + '｜' + name : name,
				path: '/pages/product/index?pid=' + this.id + (invite ? '&invite=' + invite : ''),
				imageUrl: images[0] || (this.data && this.data.thumb) || ''
			}
		},
		onShareTimeline() {
			const images = (this.data && this.data.images) || []
			const invite = this.inviteCode || uni.getStorageSync('uni.inviteCode') || ''
			const name = (this.data && this.data.name) || '好物分享'
			return {
				title: this.rewardText ? this.rewardText + '｜' + name : name,
				query: 'pid=' + this.id + (invite ? '&invite=' + invite : ''),
				imageUrl: images[0] || ''
			}
		},
		computed: {
			rewardText() {
				return shareRewardText(this.brand)
			},
			descriptionImages(){
				return String(this.data.description || '').split(',').map(s => s.trim()).filter(Boolean)
			},
			firstSku(){
				const skus = (this.data && this.data.skus) || []
				return skus[0] || {}
			},
			priceText(){
				const sku = this.firstSku
				const act = Number(sku.act_price || 0)
				return String(act > 0 ? sku.act_price : (sku.price || this.data.price || '0'))
			},
			oldPriceText(){
				const sku = this.firstSku
				const price = Number(sku.price || this.data.price || 0)
				const act = Number(sku.act_price || 0)
				return act > 0 && price > act ? String(sku.price) : ''
			},
			deliveryText(){
				const tiers = (this.deliveryRule && this.deliveryRule.tiers) || []
				if(!tiers.length) return '按门店配送规则收费'
				return tiers.map(t => {
					const min = Number(t.min_m || 0)
					const max = Number(t.max_m || 0)
					const fee = Number(t.fee_cent || 0) / 100
					const range = max > 0
						? this.formatDistance(max) + '内'
						: (min > 0 ? this.formatDistance(min) + '以上' : '不限距离')
					return range + (fee > 0 ? '￥' + fee.toFixed(2) : '免费')
				}).join('，')
			},
			minOrderText(){
				const minOrder = Number((this.deliveryRule && this.deliveryRule.min_order) || 0)
				return minOrder > 0 ? '起送￥' + minOrder.toFixed(2) : ''
			}
		},
		methods: {
			async loadInviteCode(){
				if(this.inviteCode) return
				if(!(await this.webapi.checkLogin())) return
				const res = await this.webapi.get('user/profile')
				const code = res && res.code === 0 && res.data && res.data.invite_code
				if(code){
					this.inviteCode = code
					uni.setStorageSync('uni.inviteCode', code)
				}
			},
			async init(){
				this.webapi.post("product/index",{pid:this.id}).then(res=>{
					if(res.code==0){
						this.data=res.data;
						if(res.data && res.data.name){
							uni.setNavigationBarTitle({ title: res.data.name })
						}
						// 商品返回门店时优先使用，否则沿用当前选择的门店
						if(res.data && res.data.store){
							this.store = res.data.store
						}
						this.loadDeliveryRule()
					}
				})
				this.webapi.post("product/list").then(res => {
					this.products = res.list.data
				})
				
				this.initcart()
				
			},
			async initcart(){
				if(await this.webapi.checkLogin()){
					this.webapi.post("order/cart",{action:'count'}).then((res)=>{
						this.cartCount = (res && res.data && res.data.count) || 0
					})
				}
			},
			loadDeliveryRule(){
				const storeId = (this.store && this.store.store_id) || (this.data && this.data.store_id)
				if(!storeId) return
				this.webapi.get('store/delivery-rule', { store_id: storeId }).then(res => {
					if(res.code === 0 && res.data){
						this.deliveryRule = res.data
					}
				})
			},
			formatDistance(meters){
				const value = Number(meters || 0)
				return value >= 1000 ? (value / 1000) + 'km' : value + 'm'
			},
			openStore(){
				// 不传门店坐标，门店页按用户当前位置计算距离
				uni.navigateTo({ url: '/pages/store/index' })
			},
			onStoreChanged(store){
				this.store = store || uni.getStorageSync('uni.store') || {}
				this.loadDeliveryRule()
				// 切换门店后重新拉取当前门店的商品数据
				this.init()
			},
			openNorms(action){
				this.action = action || 'cart'
				this.pid=this.id
			},
			goCart(){
				uni.switchTab({url:'/pages/user/cart'})
			},
			showService(){
				openOnlineService({ pid: this.id })
			},
			norms(pid){
				this.action = 'cart'
				this.pid=pid;
			},
			normsClose(){
				this.pid=0
				this.initcart();
			},
			
		}
	}
</script>
<style lang="scss">
	.bgfff {
		background: #fff;
		margin: 30rpx 20rpx;
		padding: 20rpx;
		border-radius: 6px;
	}

	.store-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin: 20rpx 20rpx 0;
		padding: 22rpx 24rpx;
		background: #fff;
		border-radius: 12rpx;

		.store-left {
			flex: 1;
			min-width: 0;
			display: flex;
			align-items: center;
		}

		.store-name {
			margin-left: 12rpx;
			font-size: 15px;
			color: #333;
			font-weight: 600;
			flex-shrink: 0;
			max-width: 50%;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.store-address {
			margin-left: 14rpx;
			flex: 1;
			min-width: 0;
			font-size: 12px;
			color: #999;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.store-switch {
			display: flex;
			align-items: center;
			flex-shrink: 0;
			margin-left: 16rpx;
			font-size: 12px;
			color: #63be72;
		}
	}

	.product {
		font-size: 13px;

		em {
			font-style: normal;
		}

		.price {
			color: #63be72;

			span {
				font-size: 20px;
			}
		}

		.name {
			font-size: 15px;
			padding: 5rpx 0;
		}

		.item {
			display: flex;
			font-size: 14px;
			padding: 10rpx 0;
			align-items: center;

			.n {
				width: 80rpx;
				color: #888;
			}

			.act {
				display: flex;
				align-items: center;

				.d {
					padding-left: 10rpx;
				}
			}

			.delivery-main {
				flex: 1;
				min-width: 0;
			}

			.delivery-rule {
				font-size: 13px;
				color: #333;
				line-height: 1.5;
			}

			.delivery-sub {
				margin-top: 4rpx;
				font-size: 12px;
				color: #999;
			}
		}

		.title {
			text-align: center;
			padding: 10px;
		}
	}

	.goods-carts {
		background: #fff;
		display: flex;
		align-items: center;
		position: fixed;
		left: 0;
		right: 0;
		/* #ifdef H5 */
		left: var(--window-left);
		right: var(--window-right);
		/* #endif */
		bottom: 0;
		z-index: 9999;
		padding: 10rpx 20rpx;
		padding-bottom: calc(10rpx + env(safe-area-inset-bottom));
		box-shadow: 0 -1px 6px rgba(0, 0, 0, .05);

		.entry {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			width: 100rpx;
			font-size: 22rpx;
			color: #555;

			.cart-icon {
				position: relative;
			}

			.badge {
				position: absolute;
				top: -10rpx;
				right: -18rpx;
				min-width: 28rpx;
				height: 28rpx;
				line-height: 28rpx;
				padding: 0 6rpx;
				border-radius: 14rpx;
				background: #ff4746;
				color: #fff;
				font-size: 18rpx;
				text-align: center;
			}

				// 分享按钮（原生 button）样式重置
				&.share-entry {
					padding: 0;
					margin: 0;
					line-height: 1.2;
					background: transparent;
					border: none;

					&::after {
						border: none;
					}
				}
		}

		.actions {
			flex: 1;
			display: flex;
			margin-left: 20rpx;

			.btn-cart,
			.btn-buy {
				flex: 1;
				height: 76rpx;
				line-height: 76rpx;
				text-align: center;
				border-radius: 38rpx;
				font-size: 28rpx;
			}

			.btn-cart {
				background: #e0f2e3;
				color: #63be72;
				margin-right: 16rpx;
			}

			.btn-buy {
				background: #63be72;
				color: #fff;
			}
		}
	}
	.fbox{
		height: calc(env(safe-area-inset-bottom) + 60px);
	}
</style>
<!-- http://p0.meituan.net/shangouproductapi/53fcff29eb676e30710e83c516d47c7f333533.jpg,http://p0.meituan.net/shangouproductapi/c19691600c93c2bbce3d4be9299252f7183655.jpg,http://p0.meituan.net/shangouproductapi/8295424bd3a68dac86275541cb181b52131892.jpg -->