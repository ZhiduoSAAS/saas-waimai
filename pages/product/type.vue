<template>
	<view class="product-type-page">
		<service-notify />
		<nav-bar title="分类">
			<store-switch @change="onStoreChange"></store-switch>
		</nav-bar>
		<view class="product-type">
			<scroll-view class="l" scroll-y="true">
			<view class="item" v-for="(res,i) in category" :class="categoryid==res.id?'active':''" @click="getlist(res.id)" :key="i">{{res.name}}</view>
			<!-- #ifdef H5 -->
			<view style="height:94px;"></view>
			<!-- #endif -->
		</scroll-view>
		<scroll-view class="r" scroll-y="true" @scrolltolower="getmorelist()" >
			
			<navigator hover-class="none" :url="'/pages/product/index?pid='+res.id" class="item" v-for="(res,i) in products"  :key="i">
				<view style='width: 100px'>
					<u-image :src='thumbUrl(res)'
						width='100px' height='auto' mode='widthFix' :lay-load='true' :fade="true"></u-image>
				</view>
				<view class="info">
					<view class="name">{{res.name}}</view>
					<view class="price">
						<em>￥</em>{{priceText(res)}}
					</view>
					<del class="old" v-if="oldPriceText(res)">
						原价￥{{oldPriceText(res)}}
					</del>
					<view class="cart" @click.stop="pid=res.id">
						<image src="../../static/images/cart.png" mode=""></image>
					</view>
				</view>
			</navigator>
			<view style="width: 60%;margin: 0 auto 20px;" v-if="!more"><u-divider text="亲,已经到底了!" :hairline="true"></u-divider></view>
			
			<!-- #ifdef H5 -->
			<view style="height:94px;"></view>
			<!-- #endif -->
		</scroll-view>
		<norms :pid='pid' @close='normsClose'></norms>
		</view>
	</view>
</template>

<script>
	import Norms from '@/components/Norms.vue'
	import { cachedBrand } from '@/common/js/brand.js'
	import StoreSwitch from '@/components/StoreSwitch.vue'
	import NavBar from '@/components/NavBar.vue'
	export default {
		components:{Norms,StoreSwitch,NavBar},
		data() {
			return {
				pid:0,
				category:[],
				categoryid:0,
				products:[],
				page:1,
				more:true,
			}
		},
		onLoad() {
			this.init()
		},
		onShow(){
			if(uni.getStorageSync('uni.categoryid')!=0){
				console.log("onshow")
				this.categoryid=uni.getStorageSync('uni.categoryid');
				this.getlist(this.categoryid);
				uni.setStorageSync('uni.categoryid',0);
			}
		},
		methods: {
			onStoreChange(store){
				// 切换门店后刷新当前分类商品
				this.getlist(this.categoryid)
			},
			thumbUrl(item){
				const thumb=(item.thumb || '').split(',')[0]
				return thumb ? thumb+'?imageMogr2/thumbnail/240x' : cachedBrand().logo
			},
			firstSku(item){
				return (item.skus && item.skus[0]) || {}
			},
			priceText(item){
				const sku=this.firstSku(item)
				const act=Number(sku.act_price || 0)
				return String(act > 0 ? sku.act_price : (sku.price || item.price || '0'))
			},
			oldPriceText(item){
				const sku=this.firstSku(item)
				const price=Number(sku.price || item.price || 0)
				const act=Number(sku.act_price || 0)
				return act > 0 && price > act ? String(sku.price) : ''
			},
			init(){
				this.webapi.post("product/type").then(res=>{
					this.category=[{id:0,name:'全部商品'}].concat(res.list || [])
				})
				this.getlist(0);
			},
			getlist(categoryid){
				this.categoryid=categoryid;
				this.products=[]
				this.page=1;
				this.more=true;
				this.getpages()
			},
			getpages(){
				const params={page:this.page}
				if(this.categoryid>0){
					params.categoryid=this.categoryid
				}
				this.webapi.post("product/list",params).then(res=>{
					if(res.code==0){
						this.products=this.products.concat(res.list.data)
						if(res.list.last_page<=this.page){
							this.more=false
						}
					}
				})
			},
			getmorelist(){
				if(this.more){
					this.page++;
					this.getpages()
				}
			},
			normsClose(){
				this.pid=0
			}
		}
	}
</script>

<style lang="scss">
	.product-type-page {
		height: 100vh;
		display: flex;
		flex-direction: column;
		background: #F7F8FA;
		/* #ifdef H5 */
		height: calc(100vh - 94px);
		/* #endif */
	}

	.product-type {
		font-size: 14px;
		display: flex;
		overflow: hidden;
		flex: 1;
		min-height: 0;

		.r,
		.l {
			height: 100%;
		}

		.l {
			width: 35%;
			background: #f0f0f080;

			.item {
				text-align: center;
				padding: 30rpx 0;
			}

			.active {
				background: #fff;
				position: relative;
			}

			.active:before {
				content: '';
				position: absolute;
				left: 0;
				top: 0;
				width: 2px;
				height: 100%;
				background-color: #63be72;
			}
		}

		.r {
			background: #fff;
			padding:10rpx;
			box-sizing: border-box;
			.item {
				display: flex;
				padding:12rpx 0;
				border-bottom:1px solid #f0f0f0;
				.info {
					position: relative;width: 100%;
					.price {
						font-size: 18px;
						color: #63be72;
						display: flex;
						align-items: center;
						em{font-style: normal;font-size:14px;margin-left:10rpx;}
					}
					.old {
						color: #999;
						display: inline-block;
						font-size: 11px;
						padding: 2px 0;
						margin: 0 0 10rpx 12rpx;
						text-decoration: line-through;
					
						em {
							font-size: 10px;
						}
					}
					.name {
						padding:0 5px;
						display: -webkit-box;
						-webkit-box-orient: vertical;
						-webkit-line-clamp: 3;
						overflow: hidden;
						text-overflow: ellipsis;
						width: 100%;
						line-height: 1.3;
						box-sizing: border-box;
						
					}

					.cart {
						image {
							height: 40rpx;
							width: 40rpx;
							position: absolute;
							right: 20rpx;
							bottom: 20rpx;
							border: 1px solid #63be72;
							border-radius: 50%;
							padding: 6rpx;
							display: inline-block;
						}
					}
				}
			}
		}
	}
</style>