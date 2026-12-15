<template>
	<view class="app order">
		<service-notify />
		<view class="status">
			<view class="item" v-for="(s,i) in state" :key="i" :class="status==s?'active':''" @click="changeState(s, i)">{{s}}</view>
		</view>
		<view class="items">
			<view class="item" v-for="(item,index) in list" :key="index" @click="toDetail(item)">
				<view class="status">
					<view>订单号：{{item.order_number}}</view>
					<view class="head-right">
						<view class="c8 state-text" :class="item.state_text === '待付款' ? 'unpaid' : ''">{{item.state_text}}</view>
						<view class="refund-text" v-if="item.refund_text">{{item.refund_text}}</view>
					</view>
				</view>
				<view class="prolist">
					<view class="pro" v-for="(g,i) in item.goods" :key="i">
						<view><image :src="g.image" mode="aspectFill"></image></view>
						<view class="info">
							<view class="name">{{g.name}}</view>
							<view class="sku">{{ skuLabel(g) }}</view>
							<view class="price">
								<view class="f">￥ {{g.price}}</view>
							</view>
							<view class="number">
								x {{g.num}}
							</view>
						</view>
					</view>
				</view>
				
				<view class="total">
					<view class="total-label">合计</view>
					<view class="total-amount">￥{{item.total}}</view>
					<view class="btns-area">
						<view class="btn-area-base btn-area-refund" @click.stop="toApplyRefund(item)" v-if="item.status == 1 && !item.refund_status">申请退款</view>
						<view class="btn-area-base btn-area-invoice" @click.stop="toInvoice(item)" v-if="item.status == 3">申请开票</view>
						<view class="btn-area-base btn-area-detail" @click.stop="toDetail(item)">订单详情</view>
						<view class="btn-area-base btn-area-cancel" @click.stop="toCancel(item)" v-if="item.status == 0">取消</view>
						<view class="btn-area-base btn-area-pay" @click.stop="toPay(item)" v-if="item.status == 0">去支付</view>
					</view>
				</view>
			</view>
			
			<u-empty v-if="is_empty" mode="car" text="暂无订单" icon="../../../static/img/car.png"></u-empty>
		</view>
		<u-back-top :scroll-top="scrollTop"></u-back-top>

		<refund-popup :show="refundShow" :oid="refundOid" @close="refundShow = false" @success="onRefundSuccess"></refund-popup>
	</view>
</template>

<script>
import { toast } from '../../../common/js/function';
	import RefundPopup from '@/components/RefundPopup.vue'
	import { enrichSkuNames, skuLabel as skuText } from '@/common/js/sku.js'
	export default {
		components: { RefundPopup },
		data() {
			return {
				state:['全部','待付款','待发货','配送中','已完成','售后'],status:'全部',
				
				list:[],
				page:1,
				lastPage:1,
				scrollTop:0,

				is_empty:false,
				refundShow:false,
				refundOid:''
			}
		},
		onLoad(e) {
			if(e.status){
				this.status=e.status
			}
		},
		onShow() {
			this.reload()
		},
		onReachBottom() {
			if(this.page > this.lastPage) return
			this.getList();
		},
		
		onPageScroll(e) {
		  this.scrollTop = e.scrollTop;
		},

		onPullDownRefresh() {
			const done = () => uni.stopPullDownRefresh()
			this.reload().then(done).catch(done)
		},
		
		
		methods: {
			
			reload(){
				this.list = []
				this.page = 1
				this.lastPage = 1
				this.is_empty = false
				return this.getList()
			},
			skuLabel(item){
				return skuText(item)
			},
			toApplyRefund(it){
				this.refundOid = it.order_number
				this.refundShow = true
			},
			onRefundSuccess(){
				this.refundShow = false
				this.reload()
			},
			toDetail(it){
				uni.setStorageSync('order_detail_cache', it)
				uni.navigateTo({
					url: '/pages/user/order/detail?oid=' + it.order_number
				})
			},
			toInvoice(it){
				uni.navigateTo({
					url: '/pages/user/tools/sfinvo_set2?oid=' + it.order_number + '&nums=1&fee=' + (it.total || 0)
				})
			},
			toPay(it){
				let url = "/pages/user/order/pay?price=" + it.total + "&oid=" + it.order_number
				if(it.pay_expire_at) url += "&payend=" + it.pay_expire_at
				if(it.pay_expire_text) url += "&payendtext=" + encodeURIComponent(it.pay_expire_text)
				uni.navigateTo({ url })
			},
			
			toCancel(it){
				uni.showModal({
					title: '提示',
					content: '确定取消该订单吗？',
					confirmColor: '#63be72',
					success: (res) => {
						if(!res.confirm) return
						this.webapi.post("order/cancel",{oid:it.order_number}).then(result => {
							if(result.code != 0) return toast(result.message || result.errmsg)
							this.list = []
							this.page = 1
							this.lastPage = 1
							this.getList()
						})
					}
				})
			},
			
			changeState(s, i){
				this.status		=	s
				this.state_idx	=	i
				this.list		=	[]
				this.page		=	1
				this.lastPage	=	1
				this.getList()
			},
			getList(){
				const stateMap = { '待付款': 0, '待发货': 1, '配送中': 2, '已完成': 3, '售后': 4 }
				const params = { page: this.page }
				if(this.status !== '全部' && stateMap[this.status] !== undefined){
					params.state = stateMap[this.status]
				}
				return this.webapi.get('order/list', params).then((res) => {
					if(res.code !== 0) return
					const data = res.data || {}
					const items = data.list || []
					if(this.page === 1) this.list = []
					this.list = this.list.concat(items)
					items.forEach(it => enrichSkuNames(this, it.goods))
					this.lastPage = Number(data.last_page || 1)
					this.is_empty = this.list.length === 0
					this.page++
				})
			}
		}
	}
</script>

<style lang="scss">
	page{
		background: #F7F8FA;
	}

	.order{
		padding: 0 20rpx 30rpx;

		> .status{
			display: flex;
			justify-content: space-between;
			background: #fff;
			padding: 0 10rpx;
			position: sticky;
			top: 0;
			z-index: 10;

			.item{
				flex: 1;
				text-align: center;
				padding: 24rpx 0;
				font-size: 28rpx;
				color: #666;
				position: relative;
				cursor: pointer;
			}

			.active{
				color: #63be72;
				font-weight: 600;

				&::after{
					content: '';
					position: absolute;
					left: 50%;
					transform: translateX(-50%);
					bottom: 8rpx;
					width: 40rpx;
					height: 6rpx;
					border-radius: 3rpx;
					background: #63be72;
				}
			}
		}

		.items{
			font-size: 14px;
			padding-top: 20rpx;

			.item{
				background: #fff;
				border-radius: 16rpx;
				padding: 24rpx;
				margin-bottom: 20rpx;
				box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, .03);

				.status{
					display: flex;
					justify-content: space-between;
					align-items: center;
					border-bottom: 1rpx solid #f5f5f5;
					padding-bottom: 16rpx;
					font-size: 24rpx;
					color: #999;
				}

				.head-right{
					display: flex;
					flex-direction: column;
					align-items: flex-end;
				}

				.state-text{
					color: #63be72;
				}

				.refund-text{
					margin-top: 4rpx;
					font-size: 22rpx;
					color: #FF8A00;
				}

				.unpaid{
					color: #FF8A00;
				}

				.c8{
					color: #888;
					font-size: 23rpx;
				}

				.pro{
					display: flex;
					font-size: 14px;
					align-items: center;
					padding: 20rpx 0;

					image{
						height: 160rpx;
						width: 160rpx;
						border-radius: 12rpx;
						flex-shrink: 0;
					}

					.info{
						position: relative;
						padding: 0 16rpx;
						flex: 1;
						min-width: 0;

						.name{
							line-height: 1.5;
							display: -webkit-box;
							-webkit-box-orient: vertical;
							-webkit-line-clamp: 2;
							overflow: hidden;
							text-overflow: ellipsis;
							width: 100%;
							color: #333;
						}

						.sku{
							background: #e0f2e3;
							display: inline-block;
							padding: 2px 5px;
							margin: 6rpx 0;
							font-size: 22rpx;
							color: #63be72;
							border-radius: 4rpx;
						}

						.price{
							display: flex;
							color: #63be72;
							font-size: 30rpx;
							font-weight: 600;
						}

						.number{
							right: 0;
							bottom: 0;
							position: absolute;
							color: #999;
							font-size: 24rpx;
						}
					}
				}

				.total{
					display: flex;
					justify-content: flex-end;
					align-items: center;
					padding-top: 20rpx;
					border-top: 1rpx solid #f5f5f5;

					.btns-area{
						margin-left: auto;
						display: flex;
					}

					.total-label{
						color: #888;
						font-size: 24rpx;
						margin-right: 8rpx;
					}

					.total-amount{
						color: #FF4746;
						font-size: 34rpx;
						font-weight: 600;
					}
				}

				.btn-area-base{
					height: 56rpx;
					line-height: 54rpx;
					padding: 0 20rpx;
					font-size: 24rpx;
					text-align: center;
					border-radius: 28rpx;
					margin-right: 16rpx;
					box-sizing: border-box;
				}

				.btn-area-pay,
				.btn-area-comfirm{
					background: #63be72;
					color: #fff;
				}

				.btn-area-cancel{
					background: #fff;
					color: #666;
					border: 1rpx solid #ddd;
				}

				.btn-area-detail{
					background: #fff;
					color: #666;
					border: 1rpx solid #ddd;
				}

				.btn-area-refund{
					background: #fff;
					color: #FF8A00;
					border: 1rpx solid #FF8A00;
				}

				.btn-area-invoice{
					background: #EAF7EC;
					color: #4caf5d;
				}
			}
		}
	}
</style>
