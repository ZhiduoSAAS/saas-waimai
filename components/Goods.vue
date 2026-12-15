<template>
	<view class="goods">
		<navigator hover-class="none" :url="'/pages/product/index?pid='+res.id" v-for="(res,i) in list" :key="i"
			class="product">
			<view class="side">
				<u-image :src="thumbUrl(res)" mode='widthFix' :fade="true" duration="450" height='auto'
					:lazy-load="true" width='100%'></u-image>
				<view class="box">
					<view class="title">{{res.name}}</view>
					<view class="bottom">
						<view class="prices">
							<view class="price"><em>￥</em>{{priceText(res)}}</view>
							<view class="old" v-if="oldPriceText(res)"><em>原价￥</em><del>{{oldPriceText(res)}}</del></view>
						</view>
						<image class="cart" src="../static/images/cart.png" @click.stop="handleChildClick(res.id)"></image>
					</view>
				</view>
			</view>
		</navigator>
	</view>
</template>

<script>
	import { cachedBrand } from '../common/js/brand.js'

	export default {
		name: 'Norms',
		props: {
			list: {
				type: Array,
				default: () => []
			}
		},
		data() {
			return {

			}
		},
		methods: {
			thumbUrl(item) {
				const thumb = (item.thumb || '').split(',')[0]
				return thumb ? thumb + '?imageMogr2/thumbnail/360x' : cachedBrand().logo
			},
			// 取第一个规格（无规格时回退商品自身字段）
			firstSku(item) {
				return (item.skus && item.skus[0]) || {}
			},
			priceText(item) {
				const sku = this.firstSku(item)
				const act = Number(sku.act_price || 0)
				return String(act > 0 ? sku.act_price : (sku.price || item.price || '0'))
			},
			oldPriceText(item) {
				const sku = this.firstSku(item)
				const price = Number(sku.price || item.price || 0)
				const act = Number(sku.act_price || 0)
				return act > 0 && price > act ? String(sku.price) : ''
			},
			handleChildClick(pid) {
				this.$emit('norms', pid);
			}
		}
	}
</script>

<style lang="scss">
	.goods {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-start;
		background-color: #fff;
		border-radius: 20rpx;
		padding: 20rpx;
		.product {
			width: 50%;
		}


		.product:nth-child(odd) {
			.side {
				padding-right: 6rpx;
			}
		}


		.product:nth-child(even) {
			.side {
				padding-left: 6rpx;
			}
		}

		.box {
			border-bottom-right-radius: 3px;
			border-bottom-left-radius: 3px;
			border-bottom: 1px solid #e0f2e3;
			border-left: 1px solid #e0f2e3;
			border-right: 1px solid #e0f2e3;
			margin-bottom: 20rpx;
			font-size: 14px;
			position: relative;

			.bottom {
				display: flex;
				align-items: center;
				justify-content: space-between;
				min-height: 104rpx;
				padding: 0 20rpx 10rpx 12rpx;
				box-sizing: border-box;
			}

			.prices {
				flex: 1;
				min-width: 0;
			}

			.price {
				font-size: 17px;
				padding-left: 0;
				color: #63be72;
				display: flex;
				align-items: center;
			}

			em {
				font-style: normal;
				font-size: 12px;
			}

			.old {
				color: #999;
				font-size: 11px;
				line-height: 1.6;
				margin-top: 4rpx;
				padding-left: 12rpx;
				text-decoration: line-through;

				em {
					font-size: 10px;
				}
			}

			.cart {
				width: 40rpx;
				height: 40rpx;
				border: 1px solid #63be72;
				border-radius: 50%;
				padding: 6rpx;
				display: inline-block;
				flex-shrink: 0;
				margin-left: 10rpx;
			}
		}

		.product:nth-last-child(-n+2) {
			.box {
				margin-bottom: 0;
			}
		}

		.title {
			display: -webkit-box;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 2;
			overflow: hidden;
			text-overflow: ellipsis;
			/* 固定两行高度（与 line-height 精确对应），避免第三行露出半截 */
			line-height: 20px;
			height: 40px;
			max-height: 40px;
			word-break: break-all;
			padding: 12rpx 12rpx 0;
			box-sizing: content-box;
		}


	}
</style>