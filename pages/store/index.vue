<template>
	<view class="store-page">
		<service-notify />
		<view class="list" v-if="stores.length">
			<view class="item" v-for="s in stores" :key="s.store_id" @click="choose(s)">
				<view class="info">
					<view class="name">
						{{ s.name }}
						<text class="distance" v-if="distanceText(s)">{{ distanceText(s) }}</text>
					</view>
					<view class="addr">{{ s.address }}</view>
					<view class="phone" v-if="s.business_hours">营业时间：{{ s.business_hours }}</view>
					<view class="phone" v-if="s.phone">电话：{{ s.phone }}</view>
				</view>
				<u-icon v-if="isCurrent(s)" name="checkmark" color="#63be72" size="20"></u-icon>
			</view>
		</view>
		<u-empty v-else mode="list" text="暂无门店" marginTop="80"></u-empty>
	</view>
</template>

<script>
	import webapi from '../../common/js/webapi.js'

	export default {
		data() {
			return {
				stores: [],
				lat: null,
				lng: null,
				current: {}
			}
		},
		onLoad(options) {
			this.current = uni.getStorageSync('uni.store') || {}
			if (options && options.lat && options.lng) {
				this.lat = options.lat
				this.lng = options.lng
				this.load()
				return
			}
			// 没传坐标时使用用户当前定位计算距离
			webapi.getUserLocation().then(loc => {
				if (loc) {
					this.lat = loc.lat
					this.lng = loc.lng
				}
				this.load()
			})
		},
		methods: {
			load() {
				const params = {}
				if (this.lat) params.lat = this.lat
				if (this.lng) params.lng = this.lng
				this.webapi.get('store/list', params).then(res => {
					if (res.code === 0 && res.data && res.data.list) {
						this.stores = res.data.list
					}
				})
			},
			isCurrent(store) {
				return this.current && this.current.store_id === store.store_id
			},
			distanceText(store) {
				if (store.distance === undefined || store.distance === null || store.distance === '') return ''
				const d = Number(store.distance)
				return d < 1000 ? d + 'm' : (d / 1000).toFixed(1) + 'km'
			},
			choose(store) {
				uni.setStorageSync('uni.store', store)
				uni.$emit('storeChanged', store)
				uni.navigateBack()
			}
		}
	}
</script>

<style lang="scss">
	page {
		background: #F7F8FA;
	}

	.store-page {
		padding: 20rpx;
		font-size: 28rpx;

		.item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			background: #fff;
			border-radius: 16rpx;
			padding: 28rpx 24rpx;
			margin-bottom: 20rpx;

			.info {
				flex: 1;
				min-width: 0;
				padding-right: 20rpx;
			}

			.name {
				font-size: 30rpx;
				color: #333;
			}

			.distance {
				margin-left: 10rpx;
				font-size: 24rpx;
				color: #999;
			}

			.addr {
				margin-top: 10rpx;
				font-size: 24rpx;
				color: #666;
			}

			.phone {
				margin-top: 8rpx;
				font-size: 24rpx;
				color: #999;
			}
		}
	}
</style>
