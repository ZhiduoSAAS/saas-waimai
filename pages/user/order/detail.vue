<template>
	<view class="detail-page">
		<service-notify />
		<view class="status-card">
			<view class="state">{{ order.state_text || '订单详情' }}</view>
			<view class="sub" v-if="order.delivery && order.delivery.status_text">配送进度：{{ order.delivery.status_text }}</view>
			<view class="sub" v-if="refundText">退款状态：{{ refundText }}</view>
			<view class="rider-line" v-if="order.delivery && order.delivery.rider_name">
				<view class="rider-text">
					<text class="rider-name">{{ order.delivery.rider_name }}</text>
					<text class="rider-platform" v-if="order.delivery.provider_name">{{ order.delivery.provider_name }}</text>
				</view>
				<view class="rider-call" v-if="order.delivery.rider_phone" @click="callRider">
					<u-icon name="phone" size="13" color="#fff"></u-icon>
					<text>联系骑手</text>
				</view>
			</view>
		</view>

		<view class="card" v-if="order.address && !isPickup">
			<view class="card-title">收货地址</view>
			<view class="addr-name">
				{{ order.address.nick }} {{ order.address.sex == 1 ? '先生' : '女士' }}
				<text class="phone">{{ order.address.mobile }}</text>
			</view>
			<view class="addr-detail">{{ order.address.gps_name }} {{ order.address.plate }}</view>
		</view>

		<view class="card" v-if="order.store">
			<view class="card-title">门店信息</view>
			<view class="store-box">
				<view class="store-icon">
					<u-icon name="home" size="22" color="#63be72"></u-icon>
				</view>
				<view class="store-main">
					<view class="store-name">{{ order.store.name }}</view>
					<view class="store-address" v-if="order.store.address">
						<u-icon name="map" size="13" color="#999"></u-icon>
						<text>{{ order.store.address }}</text>
					</view>
					<view class="store-meta">
						<view class="tag" v-if="order.store.business_hours">
							<u-icon name="clock" size="12" color="#666"></u-icon>
							<text>{{ order.store.business_hours }}</text>
						</view>
						<view class="store-phone" v-if="order.store.phone" @click="callStore">
							<u-icon name="phone" size="13" color="#63be72"></u-icon>
							<text>{{ order.store.phone }}</text>
						</view>
					</view>
				</view>
			</view>
		</view>

		<view class="card service-card" @click="openService">
			<view class="service-icon">
				<u-icon name="chat" size="20" color="#63be72"></u-icon>
			</view>
			<view class="service-main">
				<view class="service-title">在线客服</view>
				<view class="service-desc">订单问题可直接咨询客服</view>
			</view>
			<u-icon name="arrow-right" size="14" color="#bbb"></u-icon>
		</view>

		<view class="card delivery-card" v-if="order.delivery">
			<view class="delivery-head">
				<view class="provider">{{ order.delivery.provider_name || '配送信息' }}</view>
				<view class="delivery-status">{{ order.delivery.status_text }}</view>
			</view>
			<view class="events">
				<view class="event" v-for="(e,i) in deliveryEvents" :key="i">
					<view class="e-left">
						<view class="e-dot"></view>
						<view class="e-line" v-if="i !== deliveryEvents.length - 1"></view>
					</view>
					<view class="e-main">
						<view class="e-title">
							<text class="e-time" user-select>{{ e.timeText }}</text>
							<text user-select>{{ e.title }}</text>
						</view>
						<view class="e-sub" v-for="(line,j) in e.lines" :key="j">
							<text user-select>{{ line.text }}</text>
							<text v-if="line.phone" class="call-inline" @click="callPhone(line.phone)">拨打</text>
						</view>
					</view>
				</view>
			</view>
		</view>

		<view class="card" v-if="order.goods && order.goods.length">
			<block v-for="(g,i) in order.goods" :key="i">
				<view class="goods-item">
					<image :src="g.image" mode="aspectFill"></image>
					<view class="info">
						<view class="name">{{ g.name }}</view>
						<view class="sku">{{ skuLabel(g) }}</view>
						<view class="row-bottom">
							<view class="price-wrap">
								<text class="price">￥{{ fee(g.price) }}</text>
								<text class="origin" v-if="showOrigin(g)">￥{{ fee(g.origin_price) }}</text>
							</view>
							<view class="num">x {{ g.num }}</view>
						</view>
					</view>
				</view>
				<view class="live-row" v-if="liveImages(g).length">
					<text class="live-label">实拍图</text>
					<view class="live-list">
						<image v-for="(img,j) in liveImages(g)" :key="j" :src="img" mode="aspectFill"
							@click="previewLive(g, j)"></image>
					</view>
				</view>
			</block>
		</view>

		<view class="card">
			<view class="row">
				<text class="label">配送方式</text>
				<text>{{ isPickup ? '到店自提' : '外卖配送' }}</text>
			</view>
			<view class="row">
				<text class="label">订单编号</text>
				<text selectable>{{ order.order_number || oid }}</text>
			</view>
			<view class="row" v-if="order.greetings">
				<text class="label">贺卡内容</text>
				<text class="right-text">{{ order.greetings }}</text>
			</view>
			<view class="row" v-if="order.notes">
				<text class="label">订单备注</text>
				<text class="right-text">{{ order.notes }}</text>
			</view>
		</view>

		<view class="card">
			<view class="row">
				<text class="label">商品金额</text>
				<text>￥{{ goodsAmount.toFixed(2) }}</text>
			</view>
			<view class="row" v-if="!isPickup">
				<text class="label">配送费</text>
				<text>￥{{ fee(order.delivery_fee) }}</text>
			</view>
			<view class="row" v-if="positive(order.coupon_discount)">
				<text class="label">优惠券</text>
				<text class="minus">-￥{{ fee(order.coupon_discount) }}</text>
			</view>
			<view class="row" v-if="positive(order.member_discount)">
				<text class="label">会员优惠</text>
				<text class="minus">-￥{{ fee(order.member_discount) }}</text>
			</view>
			<view class="row" v-if="positive(order.points_discount)">
				<text class="label">积分抵扣</text>
				<text class="minus">-￥{{ fee(order.points_discount) }}</text>
			</view>
			<view class="row total">
				<text class="label">实付金额</text>
				<text class="amount">￥{{ fee(order.total) }}</text>
			</view>
		</view>

		<view class="btm-box" v-if="order.status == 0 || order.status == 2 || (order.status == 1 && !order.refund_status) || order.status == 3">
			<view class="btm-btn cancel" v-if="order.status == 0" @click="cancelOrder">取消订单</view>
			<view class="btm-btn refund" v-if="order.status == 1 && !order.refund_status" @click="applyRefund">申请退款</view>
			<view class="btm-btn invoice" v-if="order.status == 3" @click="applyInvoice">申请开票</view>
			<view class="btm-btn confirm" v-if="order.status == 2" @click="confirmOrder">确认收货</view>
			<view class="btm-btn pay" v-if="order.status == 0" @click="payOrder">去支付</view>
		</view>
	</view>
</template>

<script>
	import { toast } from '../../../common/js/function'
	import { enrichSkuNames, skuLabel as skuText } from '@/common/js/sku.js'
	import { openOnlineService } from '../../../common/js/service.js'

	export default {
		data() {
			return {
				oid: '',
				order: {}
			}
		},
		computed: {
			isPickup() {
				return Number(this.order.delivery_type) === 1
			},
			refundText() {
				const text = this.order.refund_text || ''
				return text === '已退款' ? '已原路退回' : text
			},
			deliveryEvents() {
				const d = this.order.delivery || {}
				const list = []
				if(d.delivered_at) list.push({ time: d.delivered_at, title: '订单已送达', lines: [] })
				if(d.picked_at) list.push({ time: d.picked_at, title: '骑手已取件', lines: [] })
				if(d.accepted_at) {
					const lines = []
					if(d.rider_name) lines.push({ text: '配送员：' + d.rider_name })
					if(d.rider_phone) lines.push({ text: '手机号：' + d.rider_phone, phone: d.rider_phone })
					list.push({ time: d.accepted_at, title: '骑手接单成功', lines })
				}
				if(d.dispatched_at) {
					const lines = []
					if(d.provider_order_id) lines.push({ text: '运单号：' + d.provider_order_id })
					list.push({ time: d.dispatched_at, title: '下单成功', lines })
				}
				return list.map(e => Object.assign({}, e, {
					timeText: this.hhmm(e.time)
				}))
			},
			goodsAmount() {
				return (this.order.goods || []).reduce((sum, g) => {
					const value = g.subtotal !== undefined ? Number(g.subtotal) : Number(g.price || 0) * Number(g.num || 1)
					return sum + (isFinite(value) ? value : 0)
				}, 0)
			}
		},
		onLoad(e) {
			this.oid = (e && e.oid) || ''
			const cache = uni.getStorageSync('order_detail_cache')
			if(cache && (!this.oid || cache.order_number === this.oid)){
				this.order = cache
			} else {
				this.order = { order_number: this.oid }
			}
			enrichSkuNames(this, this.order.goods)
			this.loadDetail()
		},
		methods: {
			hhmm(value) {
				const match = String(value || '').match(/(\d{2}):(\d{2})/)
				return match ? (match[1] + ':' + match[2]) : ''
			},
			fee(value) {
				return Number(value || 0).toFixed(2)
			},
			positive(value) {
				return Number(value || 0) > 0
			},
			showOrigin(good) {
				return Number(good.origin_price || 0) > Number(good.price || 0)
			},
			liveImages(good) {
				const raw = (good && good.live_images) || []
				if (Array.isArray(raw)) return raw.filter(Boolean)
				return String(raw).split(',').map(url => url.trim()).filter(Boolean)
			},
			previewLive(good, index) {
				const urls = this.liveImages(good)
				if (!urls.length) return
				uni.previewImage({
					urls,
					current: index || 0
				})
			},
			skuLabel(item) {
				return skuText(item)
			},
			loadDetail() {
				if(!this.oid) return
				this.webapi.get('order/detail', { oid: this.oid }).then(res => {
					if(res.code === 0 && res.data){
						this.order = res.data
						enrichSkuNames(this, this.order.goods)
					}
				})
			},
			confirmOrder() {
				uni.showModal({
					title: '提示',
					content: '确认已经收到商品吗？',
					confirmColor: '#63be72',
					success: (res) => {
						if(!res.confirm) return
						this.webapi.post('order/confirm', { oid: this.order.order_number || this.oid }).then(result => {
							if(result.code != 0) return toast(result.message || result.errmsg)
							toast('已确认收货')
							this.loadDetail()
						})
					}
				})
			},
			applyRefund() {
				uni.navigateTo({
					url: '/pages/user/order/refund?oid=' + (this.order.order_number || this.oid)
				})
			},
			applyInvoice() {
				uni.navigateTo({
					url: '/pages/user/tools/sfinvo_set2?oid=' + (this.order.order_number || this.oid) + '&nums=1&fee=' + (this.order.total || 0)
				})
			},
			callPhone(phone) {
				if(!phone) return
				uni.makePhoneCall({
					phoneNumber: String(phone),
					fail: () => {}
				})
			},
			callStore() {
				if(!this.order.store || !this.order.store.phone) return
				uni.makePhoneCall({
					phoneNumber: this.order.store.phone,
					fail: () => {}
				})
			},
			openService() {
				const oid = this.order.order_number || this.order.oid || this.oid
				openOnlineService(oid ? { oid } : {})
			},
			callRider() {
				if(!this.order.delivery || !this.order.delivery.rider_phone) return
				uni.makePhoneCall({
					phoneNumber: this.order.delivery.rider_phone,
					fail: () => {}
				})
			},
			payOrder() {
				let url = '/pages/user/order/pay?price=' + this.order.total + '&oid=' + (this.order.order_number || this.oid)
				if(this.order.pay_expire_at) url += '&payend=' + this.order.pay_expire_at
				if(this.order.pay_expire_text) url += '&payendtext=' + encodeURIComponent(this.order.pay_expire_text)
				uni.navigateTo({ url })
			},
			cancelOrder() {
				uni.showModal({
					title: '提示',
					content: '确定取消该订单吗？',
					confirmColor: '#63be72',
					success: (res) => {
						if(!res.confirm) return
						this.webapi.post('order/cancel', { oid: this.order.order_number || this.oid }).then(result => {
							if(result.code != 0) return toast(result.message || result.errmsg)
							toast('订单已取消')
							setTimeout(() => uni.navigateBack(), 800)
						})
					}
				})
			}
		}
	}
</script>

<style lang="scss">
	page {
		background: #F7F8FA;
	}

	.detail-page {
		padding: 24rpx 24rpx 160rpx;
	}

	.status-card {
		background: linear-gradient(135deg, #63be72, #4caf5d);
		border-radius: 20rpx;
		padding: 36rpx 32rpx;
		color: #fff;

		.state {
			font-size: 36rpx;
			font-weight: 600;
		}

		.sub {
			margin-top: 12rpx;
			font-size: 24rpx;
			opacity: .9;
		}

		.rider-line {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-top: 16rpx;
			padding: 12rpx 0;
		}

		.rider-text {
			display: flex;
			align-items: baseline;
		}

		.rider-name {
			font-size: 30rpx;
			font-weight: 600;
		}

		.rider-platform {
			margin-left: 12rpx;
			font-size: 22rpx;
			opacity: .85;
		}

		.rider-name {
			color: #fff;
		}

		.rider-platform {
			color: rgba(255, 255, 255, .85);
		}

		.rider-call {
			display: flex;
			align-items: center;
			padding: 8rpx 20rpx;
			border: 1rpx solid rgba(255, 255, 255, .85);
			border-radius: 30rpx;
			font-size: 22rpx;

			text {
				margin-left: 6rpx;
			}
		}
	}

	.card {
		background: #fff;
		border-radius: 20rpx;
		padding: 24rpx;
		margin-top: 24rpx;
	}

	.card-title {
		font-size: 28rpx;
		font-weight: 600;
		color: #333;
		margin-bottom: 16rpx;
	}

	.addr-name {
		font-size: 30rpx;
		color: #333;

		.phone {
			margin-left: 16rpx;
			font-size: 26rpx;
			color: #666;
		}
	}

	.addr-detail {
		margin-top: 8rpx;
		font-size: 26rpx;
		color: #666;
		line-height: 1.5;
	}

	.store-box {
		display: flex;
		align-items: flex-start;
	}

	.store-icon {
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		background: #e0f2e3;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		margin-right: 20rpx;
	}

	.store-main {
		flex: 1;
		min-width: 0;
	}

	.service-card {
		display: flex;
		align-items: center;
	}

	.service-icon {
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		background: #e0f2e3;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		margin-right: 20rpx;
	}

	.service-main {
		flex: 1;
		min-width: 0;
	}

	.service-title {
		font-size: 30rpx;
		font-weight: 600;
		color: #333;
	}

	.service-desc {
		margin-top: 6rpx;
		font-size: 24rpx;
		color: #999;
	}

	.store-name {
		font-size: 30rpx;
		font-weight: 600;
		color: #333;
	}

	.store-address {
		margin-top: 8rpx;
		font-size: 24rpx;
		color: #999;
		line-height: 1.5;
		display: flex;
		align-items: center;

		text {
			margin-left: 6rpx;
		}
	}

	.store-meta {
		display: flex;
		align-items: center;
		margin-top: 12rpx;
	}

	.tag {
		padding: 4rpx 14rpx;
		background: #f5f5f5;
		border-radius: 8rpx;
		font-size: 22rpx;
		color: #666;
		display: inline-flex;
		align-items: center;

		text {
			margin-left: 6rpx;
		}
	}

	.store-phone {
		margin-left: 20rpx;
		font-size: 24rpx;
		color: #63be72;
		display: inline-flex;
		align-items: center;

		text {
			margin-left: 6rpx;
		}
	}

	.store-address,
	.tag,
	.store-phone {
		u-icon {
			display: inline-flex;
			align-items: center;
			vertical-align: middle;
			line-height: 1;
		}

		text {
			line-height: 1;
		}
	}

	.muted {
		font-size: 24rpx;
		color: #999;
		margin-top: 6rpx;
		line-height: 1.5;
	}

	.live-row {
		display: flex;
		align-items: flex-start;
		padding: 16rpx 0 20rpx;
		border-top: 1rpx solid #f5f5f5;
	}

	.live-label {
		flex-shrink: 0;
		width: 96rpx;
		font-size: 24rpx;
		color: #999;
		line-height: 96rpx;
	}

	.live-list {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		margin-right: -12rpx;

		image {
			width: 96rpx;
			height: 96rpx;
			border-radius: 8rpx;
			margin-right: 12rpx;
			margin-bottom: 12rpx;
			flex-shrink: 0;
		}
	}

	.rider {
		display: flex;
		align-items: center;
	}

	.call {
		margin-left: 16rpx;
		color: #63be72;
		text-decoration: underline;
	}

	.green {
		color: #63be72;
	}

	.rider-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 8rpx 0 20rpx;
	}

	.rider-name {
		font-size: 30rpx;
		font-weight: 600;
		color: #333;
	}

	.rider-platform {
		margin-left: 12rpx;
		font-size: 22rpx;
		color: #999;
		font-weight: 400;
	}

	.rider-status {
		margin-top: 6rpx;
		font-size: 24rpx;
		color: #63be72;
	}

	.call-btn {
		display: flex;
		align-items: center;
		padding: 10rpx 22rpx;
		border: 1rpx solid #63be72;
		border-radius: 30rpx;
		color: #63be72;
		font-size: 24rpx;

		text {
			margin-left: 6rpx;
		}
	}

	.delivery-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-bottom: 20rpx;
		border-bottom: 1rpx solid #f5f5f5;
	}

	.provider {
		font-size: 30rpx;
		font-weight: 600;
		color: #333;
	}

	.delivery-status {
		font-size: 24rpx;
		color: #63be72;
	}

	.events {
		padding-top: 20rpx;
	}

	.event {
		display: flex;
	}

	.e-left {
		width: 32rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: stretch;
	}

	.e-dot {
		width: 16rpx;
		height: 16rpx;
		border-radius: 50%;
		background: #63be72;
		margin-top: 8rpx;
		flex-shrink: 0;
	}

	.e-line {
		flex: 1;
		width: 2rpx;
		background: #e6e6e6;
		margin: 6rpx 0;
	}

	.e-main {
		flex: 1;
		padding: 0 0 28rpx 20rpx;
	}

	.event:last-child .e-main {
		padding-bottom: 0;
	}

	.e-title {
		font-size: 28rpx;
		color: #333;
	}

	.e-time {
		margin-right: 12rpx;
		color: #666;
	}

	.e-sub {
		margin-top: 8rpx;
		font-size: 24rpx;
		color: #999;
		line-height: 1.6;
	}

	.call-inline {
		margin-left: 14rpx;
		color: #63be72;
		text-decoration: underline;
	}

	.goods-item {
		display: flex;
		padding: 20rpx 0;

		& + .goods-item {
			border-top: 1rpx solid #f5f5f5;
		}

		image {
			width: 160rpx;
			height: 160rpx;
			border-radius: 12rpx;
			flex-shrink: 0;
		}

		.info {
			flex: 1;
			min-width: 0;
			padding-left: 20rpx;
			display: flex;
			flex-direction: column;

			.name {
				font-size: 28rpx;
				color: #333;
				line-height: 1.5;
				display: -webkit-box;
				-webkit-box-orient: vertical;
				-webkit-line-clamp: 2;
				overflow: hidden;
			}

			.sku {
				align-self: flex-start;
				margin-top: 8rpx;
				padding: 2rpx 10rpx;
				font-size: 22rpx;
				color: #63be72;
				background: #e0f2e3;
				border-radius: 4rpx;
			}

			.row-bottom {
				display: flex;
				align-items: center;
				justify-content: space-between;
				margin-top: auto;

				.price-wrap {
					display: flex;
					align-items: baseline;

					.price {
						color: #63be72;
						font-size: 30rpx;
						font-weight: 600;
					}

					.origin {
						margin-left: 10rpx;
						color: #999;
						font-size: 22rpx;
						text-decoration: line-through;
					}
				}

				.num {
					color: #999;
					font-size: 24rpx;
				}
			}
		}
	}

	.row {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		padding: 18rpx 0;
		font-size: 28rpx;
		color: #333;

		& + .row {
			border-top: 1rpx solid #f5f5f5;
		}

		.label {
			color: #888;
			flex-shrink: 0;
			margin-right: 20rpx;
		}

		.right-text {
			text-align: right;
			color: #666;
			font-size: 26rpx;
			line-height: 1.5;
		}

		.minus {
			color: #63be72;
		}

		&.total .amount {
			color: #FF4746;
			font-size: 32rpx;
			font-weight: 600;
		}
	}

	.btm-box {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		display: flex;
		justify-content: flex-end;
		background: #fff;
		padding: 20rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
		box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, .06);
	}

	.btm-btn {
		height: 72rpx;
		line-height: 70rpx;
		padding: 0 40rpx;
		border-radius: 36rpx;
		font-size: 28rpx;
		margin-left: 20rpx;
		box-sizing: border-box;

		&.cancel {
			background: #fff;
			color: #666;
			border: 1rpx solid #ddd;
		}

		&.pay,
		&.confirm {
			background: #63be72;
			color: #fff;
		}

		&.refund {
			background: #fff;
			color: #FF8A00;
			border: 1rpx solid #FF8A00;
		}

		&.invoice {
			background: #EAF7EC;
			color: #4caf5d;
		}
	}
</style>
