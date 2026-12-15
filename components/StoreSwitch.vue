<template>
	<view class="store-switch" :class="{ full }" @click="goSelect">
		<u-icon name="map" size="16" color="#333"></u-icon>
		<text class="label">{{ current.name || '选择门店' }}</text>
		<u-icon name="arrow-right" size="12" color="#666"></u-icon>
	</view>
</template>

<script>
	import webapi from '../common/js/webapi.js'

	const STORE_KEY = 'uni.store'

	export default {
		name: 'StoreSwitch',
		props: {
			// 外部传入的当前门店（如下单页）
			store: {
				type: Object,
				default: null
			},
			// 传给门店选择页用于计算距离（如下单页收货地址经纬度）
			lat: {
				type: [Number, String],
				default: null
			},
			lng: {
				type: [Number, String],
				default: null
			},
			// 是否完整显示门店名称（不做省略）
			full: {
				type: Boolean,
				default: false
			}
		},
		data() {
			return {
				innerStore: null
			}
		},
		computed: {
			current() {
				return this.store || this.innerStore || {}
			}
		},
		mounted() {
			if (!this.store) {
				this.innerStore = uni.getStorageSync(STORE_KEY) || null
				if (!this.innerStore || !this.innerStore.store_id) {
					webapi.ensureStore().then((store) => {
						if (store && !this.store) {
							this.innerStore = store
						}
					})
				}
			}
			uni.$on('storeChanged', this.onStoreChanged)
		},
		beforeDestroy() {
			uni.$off('storeChanged', this.onStoreChanged)
		},
		methods: {
			onStoreChanged(store) {
				if (!this.store) {
					this.innerStore = store
				}
				this.$emit('change', store)
			},
			goSelect() {
				let url = '/pages/store/index'
				const hasCoords = this.lat !== undefined && this.lat !== null && this.lat !== '' &&
					this.lng !== undefined && this.lng !== null && this.lng !== ''
				if (hasCoords) {
					url += '?lat=' + this.lat + '&lng=' + this.lng
				}
				uni.navigateTo({ url })
			}
		}
	}
</script>

<style lang="scss" scoped>
	.store-switch {
		display: inline-flex;
		align-items: center;
		max-width: 70%;
		padding: 10rpx 20rpx;
		background: rgba(255, 255, 255, .92);
		border-radius: 30rpx;
		font-size: 26rpx;
		color: #333;

		.label {
			margin: 0 8rpx;
			max-width: 300rpx;
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}

		&.full {
			display: flex;
			width: 100%;
			max-width: 100%;
			padding-left: 0;
			padding-right: 0;
			background: transparent;

			.label {
				flex: 1;
				max-width: none;
				white-space: normal;
				overflow: visible;
				word-break: break-all;
			}
		}
	}
</style>
