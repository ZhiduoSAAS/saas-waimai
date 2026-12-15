<template>
	<view>
		<service-notify />
		<nav-bar title="购花篮">
			<store-switch @change="onStoreChange"></store-switch>
		</nav-bar>
		<u-empty class="cartempty" v-if="list.length==0" mode="car" text="您的购花篮里面什么都没有" icon="/static/images/car.png">
		</u-empty>
		<view v-else
			style="display: flex;justify-content: space-between;border-bottom: 10px solid #f7f8fa;background: #fff;padding:10px;font-size: 14px;color: #888;">
			<view>鲜花库存有限，请尽快下单</view>
			<view @click="edit" style="color: #63be72;">{{isedit?'完成':"编辑"}}</view>
		</view>
		<u-loading-page loading-text="loading..."></u-loading-page>
		<view class="cartlist">
			<view class="item" v-for="(res,i) in list" :key="i">
				<view style="margin-right:10px;box-sizing: border-box;width:42px;cursor: pointer;"  @click="list[i].check=!list[i].check">
					<view  >
						<u-icon size="19" :color="res.check?'#63be72':'#888'"
							:name="res.check?'checkmark-circle-fill':'checkmark-circle'"></u-icon>

					</view>
				</view>
				<view><u-image :src="itemImage(res)" width="180rpx"
						height="180rpx"></u-image></view>
				<view class="info">
					<view class="name">{{res.name}}</view>
					<view class="sku">{{ skuLabel(res) }}</view>
					<view class="price">
						<view class="f">￥{{itemPrice(res)}}</view>
						<!-- <view class="old">￥{{res.old_price}}</view> -->
					</view>
					<view class="number">
						<u-number-box buttonSize="26" v-model="res.num" @change="onChange($event, res)"></u-number-box>
					</view>
				</view>
			</view>
		</view>
		<view class="cart-btn-box" v-if="list.length>0">
			<view class="cart-btn">
				<view class="c" style="cursor: pointer;" @click="all">
					<u-icon size="19" :color="check?'#63be72':'#888'"
						:name="check?'checkmark-circle-fill':'checkmark-circle'"></u-icon>
					<view style="padding:0 10rpx;">全选</view>
					<view style="color: #63be72;" v-if="!isedit">
						合计：￥{{totalPrice}}
					</view>
				</view>
				<view class="btn" style="cursor: pointer;" @click.stop="op">{{!isedit?'结算':"删除"}}</view>
			</view>
		</view>
		<view class="app">
			<goodslike></goodslike>
			<goods :list='products' @norms="norms"></goods>
		</view>
		<norms :pid='pid' @close='normsClose'></norms>
		
	</view>
</template>

<script>
	import Goods from '@/components/Goods.vue'
	import Norms from '@/components/Norms.vue'
	import goodslike from '@/components/Goodslike.vue'
	import StoreSwitch from '@/components/StoreSwitch.vue'
	import NavBar from '@/components/NavBar.vue'
	import { enrichSkuNames, skuLabel as skuText } from '@/common/js/sku.js'
	export default {
		components: {
			Goods,
			Norms,
			goodslike,
			StoreSwitch,
			NavBar
		},
		data() {
			return {
				check: false,
				products: [],
				pid: 0,
				list: [],
				isedit: false,
			}
		},
		computed: {
			totalPrice() {
				return this.list.reduce((sum, item) => {
					return sum + (item.check ? Number(this.itemPrice(item)) * Number(item.num || 0) : 0)
				}, 0).toFixed(2)
			}
		},
		onLoad() {
			this.init();
			this.cart()
		},
		onShow() {
			this.cart();
		},
		methods: {
			onStoreChange(store) {
				// 切换门店后刷新购物车数据
				this.cart()
			},
			pickImage(value) {
				if (!value) return ''
				if (Array.isArray(value)) return this.pickImage(value[0])
				if (typeof value === 'string') return value.split(',')[0].trim()
				if (typeof value === 'object') return this.pickImage(value.url || value.src || value.image || '')
				return ''
			},
			itemImage(item) {
				if (!item) return ''
				const fields = [
					item.image, item.thumb, item.thumb_url, item.image_url,
					item.cover, item.pic, item.img, item.goods_image, item.goods_thumb,
					item.goods_img, item.sku_image, item.sku_thumb, item.product_image, item.images
				]
				for (let i = 0; i < fields.length; i++) {
					const url = this.pickImage(fields[i])
					if (url) return url
				}
				return ''
			},
			itemPrice(item) {
				const act = Number((item && item.act_price) || 0)
				const price = Number((item && item.price) || 0)
				return Number(act > 0 ? act : price).toFixed(2)
			},
			skuLabel(item) {
				return skuText(item)
			},
			init() {
				this.webapi.post("product/list").then(res => {
					this.products = res.list.data
				})
			},
			async cart() {
				if (await this.webapi.checkLogin()) {
					this.webapi.get('order/cart').then((res) => {
						this.list = res.list.map(item => {
							return {
								...item,
								check: true
							}
						})
						this.check = this.list.length > 0
						enrichSkuNames(this, this.list)
					})
				}
			},
			edit() {
				this.isedit = !this.isedit
				this.list = this.list.map(item => {
					return {
						...item,
						check: false
					};
				});
			},
			norms(pid) {
				this.pid = pid;
			},
			normsClose() {
				this.pid = 0
				this.cart();
			},
			// 全选
			all() {
				this.check = !this.check;
				this.list = this.list.map(item => {
					return {
						...item,
						check: this.check
					};
				});
			},
			op() {
				const selectedItems = this.list
					.filter(item => item.check === true)
					.map(item => ({
						pid: item.pid,
						num: item.num,
						cart_id: item.cart_id,
						sku_id: item.sku_id,
						act_id: item.act_id || 0
					}));
				console.log(selectedItems.length)
				if(selectedItems.length==0){
					uni.showToast({
						title:'请选择最少一个商品',icon:'none'
					})
					return false
				}
				if(this.isedit){
					const selectedIds=  selectedItems.map(item=>item.cart_id).join(',')
					this.webapi.post("order/cart",{action:'delete',ids:selectedIds}).then(res=>{
						if(res.code==0){
							this.cart();
							uni.showToast({
								title:'删除成功',icon:'none'
							})
							this.isedit=false
						}
					})
				}else{
					uni.navigateTo({
						url:'/pages/user/order/create?data='+JSON.stringify(selectedItems)
					})
				}
				
			},
			onChange(e, item) {
				const num = Number(e && e.value !== undefined ? e.value : e)
				if (!item || !item.cart_id || !num || num < 1) return true
				this.webapi.post('order/cart', { action: 'num', cart_id: item.cart_id, num })
				return true
			}
		}
	}
</script>

<style lang="less">
	page {
		background: #F7F8FA;
	}

	.app {
		padding: 20rpx;
	}

	.cartempty,
	.u-empty {
		width: 100%;
		background: #fff;
		padding-bottom: 200rpx;
	}

	.cartlist {
		background-color: #fff;
		padding: 0 10px;

		.item {
			display: flex;
			font-size: 14px;
			align-items: center;
			padding: 10px 0;
			border-bottom: 1px solid #f0f0f0;

			.info {
				position: relative;
				padding: 0 10px;

				.name {
					line-height: 1.5;
					display: -webkit-box;
					-webkit-box-orient: vertical;
					-webkit-line-clamp: 2;
					overflow: hidden;
					text-overflow: ellipsis;
					width: 100%;
				}

				.sku {
					background: #e0f2e3;
					display: inline-block;
					padding: 2px 5px;
					margin-bottom: 5px;
					font-size: 12px;
					color: #63be72;
				}

				.price {
					display: flex;
					color: #63be72;

					.old {
						text-decoration: line-through;
						background: #e0f2e3;
						display: inline-block;
						font-size: 11px;
						padding: 2px 6px;
						margin: 0 0 10rpx 12rpx;
						border-radius: 4rpx;
					}
				}

				.number {
					right: 0;
					bottom: 0px;
					position: absolute;
				}
			}
		}

		.item:last-child {
			border: none;
		}
	}

	.cart-btn-box {
		display: flex;
		flex-direction: column;
		position: fixed;
		left: 0;
		right: 0;
		left: var(--window-left);
		right: var(--window-right);
		bottom: 0;
		z-index: 997;
		/* #ifdef H5 */
		padding-bottom: calc(env(safe-area-inset-bottom) + 50px);

		/* #endif */
		/* #ifndef H5 */
		padding-bottom: 0;

		/* #endif */
		width: 100%;

		.cart-btn {
			height: 50px;
			width: 100%;
			background-color: #fff;
			border-top: 1px solid rgba(0, 0, 0, 0.13);
			display: flex;
			align-items: center;

			.c {
				display: flex;
				width: 65%;
				padding: 10px;
				align-items: center;
				font-size: 15px;
			}

			.btn {
				width: 35%;
				background: #63be72;
				color: #fff;
				font-size: 14px;
				border-radius: 10px;
				text-align: center;
				line-height: 40px;
				height: 40px;
				margin: 5px 10px;
			}
		}
	}
</style>