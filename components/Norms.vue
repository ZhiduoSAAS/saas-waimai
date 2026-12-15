<template>
	<view>
		<u-popup :show="show" :closeable='true' :safe-area-inset-bottom="safeAreaInsetBottom" @close='close'>
			<view class="norms">

				<view class="head" v-if="index>=0">
					<view class="head-img" v-if="thumb" @click="screen(thumb)">
						<u-image :src='thumb+"?imageMogr2/thumbnail/240x"' width="160rpx" height="160rpx"
							mode="aspectFill" :radius="12"></u-image>
					</view>
					<view class="head-info">
						<view class="name">{{data.name}}</view>
						<view class="price-line">
							<text class="price">￥{{skuPrice}}</text>
							<del class="old" v-if="skuOldPrice">￥{{skuOldPrice}}</del>
						</view>
					</view>
				</view>
				<view class="norms-title">规格</view>
				<view class="select">
					<view v-for="(sku,i) in data.skus" :class="index==i?'active':''" @click="index=i;thumb=(sku.image==''?thumb:sku.image)" :key="i"
						class="item">
						<view style="position: relative;" v-if="sku.image!=''">
							<u-image :src='sku.image+"?imageMogr2/thumbnail/240x"' width='100%' height='auto'
								mode='widthFix'></u-image>
							<view class="screen" @click.stop="screen(sku.image)">
								<image src="../static/images/icon/screen.png" style="width:20px;height:20px;"></image>
							</view>
						</view>
						<view class="name">{{sku.name || '默认规格'}}</view>
					</view>
				</view>
				<view class="btn">
					<span class="norms-title">数量</span>
					<u-number-box v-model="value" @change="valChange"></u-number-box>
				</view>
				<view class="btn">
					<view class="cart" @click="cart">加入购物车</view>
					<view class="buy" @click="buy">立即购买</view>
				</view>
			</view>
		</u-popup>
	</view>
</template>

<script>
	export default {
		name: "Norms",
		props: {
			pid: {
				type: Number,
				default: 0
			},
			// 触发弹窗的动作：cart 加入购物车 / buy 立即购买（单规格商品直接执行，不弹窗）
			action: {
				type: String,
				default: 'cart'
			}
		},
		data() {
			return {
				thumb:'',
				show: false,
				value: 1,
				data: {},
				index: -1,
				// tab 页面下方已有原生 tabBar，无需再叠加安全区
				safeAreaInsetBottom: true,
			}
		},
		watch: {
			pid(n, o) {
				if (n != o && n != 0) {
					this.load();
				}
			}
		},
		computed: {
			currentSku() {
				const skus = (this.data && this.data.skus) || []
				return skus[this.index] || {}
			},
			skuPrice() {
				const sku = this.currentSku
				const act = Number(sku.act_price || 0)
				const price = Number(act > 0 ? sku.act_price : (sku.price || 0))
				return price.toFixed(2)
			},
			skuOldPrice() {
				const sku = this.currentSku
				const price = Number(sku.price || 0)
				const act = Number(sku.act_price || 0)
				return act > 0 && price > act ? price.toFixed(2) : ''
			}
		},
		methods: {
			close() {
				this.show = false;
				this.$emit('close');
			},
			isTabPage() {
				const pages = getCurrentPages() || []
				const route = pages.length ? pages[pages.length - 1].route : ''
				return ['pages/index', 'pages/product/type', 'pages/user/cart', 'pages/user/index'].indexOf(route) > -1
			},
			normalizeSkus(raw) {
				const list = Array.isArray(raw) ? raw : []
				return list.map(item => {
					const sku = Object.assign({}, item || {})
					const id = sku.sku_id
					if (id === undefined || id === null || id === '') {
						if (sku.id !== undefined && sku.id !== null && sku.id !== '') sku.sku_id = sku.id
						else if (sku.skuId !== undefined && sku.skuId !== null && sku.skuId !== '') sku.sku_id = sku.skuId
						else if (sku.goods_sku_id !== undefined && sku.goods_sku_id !== null && sku.goods_sku_id !== '') sku.sku_id = sku.goods_sku_id
					}
					return sku
				})
			},
			resolveSkuId(sku, data) {
				if (sku) {
					const values = [sku.sku_id, sku.id, sku.skuId, sku.goods_sku_id]
					for (let i = 0; i < values.length; i++) {
						if (values[i] !== undefined && values[i] !== null && values[i] !== '') return values[i]
					}
				}
				if (data) {
					const values = [data.sku_id, data.skuId, data.default_sku_id]
					for (let i = 0; i < values.length; i++) {
						if (values[i] !== undefined && values[i] !== null && values[i] !== '') return values[i]
					}
				}
				return ''
			},
			resolvePid() {
				const pid = Number(this.pid) || Number(this.data && (this.data.id || this.data.pid || this.data.goods_id)) || 0
				return pid
			},
			async load() {
				this.safeAreaInsetBottom = !this.isTabPage()
				uni.showLoading({
					title: '加载中...'
				})
				let res = await this.webapi.post("product/norms", {
					pid: this.pid
				}, { silent: true })
				let data = (res && res.code === 0 && res.data) ? res.data : null
				let skus = this.normalizeSkus(data && data.skus)
				// 规格接口未返回规格时回退商品详情，避免下单/加购缺少 sku_id
				if (!skus.length) {
					const detail = await this.webapi.post("product/index", { pid: this.pid }, { silent: true })
					if (detail && detail.code === 0 && detail.data) {
						data = Object.assign({}, data || {}, detail.data)
						skus = this.normalizeSkus(detail.data.skus)
					}
				}
				uni.hideLoading()
				if (!data) {
					uni.showToast({
						title: (res && (res.errmsg || res.msg)) || '系统繁忙',
						icon: 'none'
					})
					return false
				}
				if (!skus.length) {
					const fallbackId = this.resolveSkuId({}, data)
					if (fallbackId !== '') {
						skus = [{
							sku_id: fallbackId,
							name: '默认规格',
							price: data.price,
							act_price: data.act_price,
							image: data.thumb || ''
						}]
					}
				}
				data = Object.assign({}, data, { skus })
				this.thumb = data.thumb || ''
				this.data = data;
				this.index = skus.length ? 0 : -1;
				// 单规格商品无需选择规格，直接执行对应动作
				if (skus.length === 1) {
					if (this.action === 'buy') {
						this.buy()
					} else {
						this.cart()
					}
					// 动作内部已在同步阶段捕获 pid/sku，此时可安全关闭并重置 pid
					this.close()
					return
				}
				this.show = true;
			},
			// 全屏
			screen(url) {
				uni.previewImage({
					urls: [url],
					current: 0
				});
			},
			async cart(){
				// 先同步取出参数，避免弹窗关闭后父组件把 pid 重置为 0
				const pid = this.resolvePid()
				const sku = (this.data.skus || [])[this.index] || {}
				const skuId = this.resolveSkuId(sku, this.data)
				const num = this.value
				if (!pid || skuId === '') {
					uni.showToast({ title: '缺少商品或规格', icon: 'none' })
					return
				}
				if(await this.webapi.checkLogin()){
					this.webapi.post("order/cart",{action:'op',pid:pid,sku_id:skuId,num:num}).then((res)=>{
						if(res && res.code === 0){
							uni.showToast({
								title:'成功添加到购物车',icon:'none'
							})
							this.close()
						}else{
							uni.showToast({
								title:(res && (res.errmsg || res.msg)) || '添加失败',icon:'none'
							})
						}
					})
				}else{
					this.close()
					uni.navigateTo({
						url:'/pages/user/account/login'
					})
				}
			},
			async buy(){
				// 先同步取出参数，避免弹窗关闭后父组件把 pid 重置为 0
				const pid = this.resolvePid()
				const sku = (this.data.skus || [])[this.index] || {}
				const skuId = this.resolveSkuId(sku, this.data)
				const num = this.value
				if (!pid || skuId === '') {
					uni.showToast({ title: '缺少商品或规格', icon: 'none' })
					return
				}
				if(await this.webapi.checkLogin()){
					var data=[{'pid':pid,sku_id:skuId,num:num,act_id:sku.act_id||0}];
					uni.navigateTo({
						url:'/pages/user/order/create?data='+JSON.stringify(data),
					})
				}else{
					uni.navigateTo({
						url:'/pages/user/account/login'
					})
				}
				this.close()

			},
			valChange() {},
			

		}
	}
</script>

<style lang="less">
	.norms {
		
		position: relative;
		padding: 20rpx;
		font-size: 13px;
		

		.select {
			display: flex;
			flex-wrap: wrap;
			justify-items: flex-start;
			// justify-content: space-around;


			.item {
				width: calc(33.33% - 20rpx);
				background-color: #f0f0f0;
				margin-top: 20rpx;
				margin: 20rpx 8rpx 0;
				text-align: center;
				// padding:10rpx;
				border: 1px solid #fff;
				border-radius: 10rpx;

				.name {
					line-height: 30px;
					color: #444;
				}
			}

			.active {
				background-color: #e0f2e3;
				border: 1px solid #63be72;

				.name {
					color: #63be72;
				}
			}

			.screen {
				background: rgba(18, 17, 17, 0.47);
				position: absolute;
				width: 20px;
				right: 10rpx;
				top: 10rpx;
				height: 20px;
				border-radius: 10rpx;
			}
		}

		.norms-title {
			font-size: 14px;
			font-weight: 600;
		}

		.btn {
			display: flex;
			padding: 10px 0;
			justify-content: space-between;
			align-items: center;

			.cart,
			.buy {
				text-align: center;
				font-size: 13px;
				width: 50%;
				border-radius: 100rpx;
				line-height: 80rpx;
				width: 49%;
			}

			.cart {
				background: #e0f2e3;
				color: #63be72;
			}

			.buy {
				background: #63be72;
				color: #fff;
			}
		}

		.head {
			display: flex;
			align-items: flex-start;
			margin-bottom: 24rpx;

			.head-img {
				width: 160rpx;
				height: 160rpx;
				flex-shrink: 0;
				margin-right: 20rpx;
				border-radius: 12rpx;
				overflow: hidden;
			}

			.head-info {
				flex: 1;
				min-width: 0;

				.name {
					font-size: 14px;
					color: #333;
					line-height: 1.5;
					padding-right: 40rpx;
					display: -webkit-box;
					-webkit-box-orient: vertical;
					-webkit-line-clamp: 2;
					overflow: hidden;
				}

				.price-line {
					margin-top: 12rpx;
					display: flex;
					align-items: baseline;

					.price {
						color: #63be72;
						font-size: 18px;
					}

					.old {
						color: #999;
						font-size: 12px;
						margin-left: 10rpx;
						text-decoration: line-through;
					}
				}
			}
		}
	}
</style>