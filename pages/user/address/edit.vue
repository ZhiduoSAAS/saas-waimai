<template>
	<view class="app">
		<service-notify />
		<view class="addr-top">
			<map class="map" :longitude="mapLng" :latitude="mapLat" :scale="16" :markers="markers"></map>
			<view class="mapbox">
				<view class="address-box location-box">
					<view class="addr">
						<view class="addr-main">
							<view class="addr-name">{{data.gps_name || '请选择收货地址'}}</view>
							<view class="addr-detail">{{data.gps_address}}</view>
						</view>
						<view class="edit-btn" @click="edit_location()">修改地址</view>
					</view>
				</view>
			</view>
		</view>

		<view class="address-box form-box">
			<view class="item">
				<view class="name">门牌号</view>
				<view class="ipt">
					<u--input type="text" placeholder="详细地址，例1层101室" border="none" v-model="data.plate" clearable></u--input>
				</view>
			</view>
			<view class="item">
				<view class="name">联系人</view>
				<view class="ipt">
					<u--input placeholder="请输入联系人姓名" border="none" v-model="data.nick"></u--input>
				</view>
			</view>
			<view class="item">
				<view class="name">手机号</view>
				<view class="ipt">
					<u--input type="number" maxlength="11" placeholder="请输入手机号" border="none" v-model="data.mobile"></u--input>
				</view>
			</view>
			<view class="save-wrap">
				<u-button color="#63be72" shape="circle" @click="save" text="保存地址"></u-button>
			</view>
		</view>
	</view>
</template>

<script>
	export default {
		components: {},
		data() {
			return {
				keyword: '',
				aid: '',
				data: {
					gps_address: "",
					gps_lat: "",
					gps_lng: "",
					gps_name: "",
					mobile: "",
					nick: "",
					plate: "",
					sex: 1
				}
			}
		},
		onLoad(e) {
			if (e.id) {
				this.aid = e.id
				this.getUserAddr();
			} else {
				this.edit_location();
				uni.setNavigationBarTitle({
					title: '新增地址'
				})
			}
		},
		computed: {
			mapLat() {
				const v = Number(this.data.gps_lat)
				return isFinite(v) && v ? v : 30.674064
			},
			mapLng() {
				const v = Number(this.data.gps_lng)
				return isFinite(v) && v ? v : 103.852381
			},
			markers() {
				const lat = Number(this.data.gps_lat)
				const lng = Number(this.data.gps_lng)
				if (!isFinite(lat) || !isFinite(lng) || !lat || !lng) return []
				return [{
					id: 1,
					latitude: lat,
					longitude: lng,
					width: 30,
					height: 30,
					iconPath: '/static/images/icon/marker.png'
				}]
			}
		},
		methods: {
			getUserAddr() {
				this.webapi.post("user/address", {
					action: 'info',
					id: this.aid
				}).then((res) => {
					if (res.code == 0) {
						this.data = res.data
					}
				})
			},
			edit_location() {
				let this_ = this
				uni.chooseLocation({
					success(res) {
						this_.data.gps_name = res.name
						this_.data.gps_address = res.address
						this_.data.gps_lat = res.latitude
						this_.data.gps_lng = res.longitude
					},
					fail(e) {
						uni.showToast({
							title: '地址信息获取失败',
							icon: 'none'
						})
					}
				})
			},
			save(){
				if(!this.data.gps_name){
					uni.showToast({title:'请选择收货地址', icon:'none'})
					return
				}
				if(!this.data.nick){
					uni.showToast({title:'请输入联系人', icon:'none'})
					return
				}
				if(!/^1\d{10}$/.test(this.data.mobile || '')){
					uni.showToast({title:'请输入正确的手机号', icon:'none'})
					return
				}
				this.webapi.post("user/address",{action:'save',data:JSON.stringify(this.data)}).then((res)=>{
					if(res.code==0){
						uni.showToast({
							title: res.msg || '保存成功',
							icon: 'none'
						})
						setTimeout(()=>{
							uni.navigateBack({
								delta:1
							})
						},1500)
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

	.app {
		font-size: 14px;
		padding-bottom: env(safe-area-inset-bottom);
	}

	.b {
		font-size: 15px;
		font-weight: 600;
	}

	.map {
		width: 100%;
		height: 220px;
		z-index: 10;
	}

	.addr-top {
		position: relative;
		width: 100%;
	}

	.mapbox {
		position: absolute;
		bottom: 10px;
		z-index: 888;
		width: 100%;
	}

	.address-box {
		background: #fff;
		border-radius: 16rpx;
		margin: 20rpx 24rpx 0;
		box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, .04);
	}

	.location-box {
		padding: 24rpx;
		margin: 0 24rpx;
	}

	.addr {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.addr-main {
		flex: 1;
		min-width: 0;
		padding-right: 20rpx;
	}

	.addr-name {
		font-size: 15px;
		font-weight: 600;
		color: #333;
		padding-bottom: 10rpx;
	}

	.addr-detail {
		font-size: 12px;
		color: #555;
		line-height: 1.5;
	}

	.edit-btn {
		flex-shrink: 0;
		color: #63be72;
		border: 1rpx solid #63be72;
		border-radius: 30rpx;
		padding: 8rpx 22rpx;
		font-size: 24rpx;
	}

	.form-box {
		padding: 0 24rpx;
	}

	.item {
		display: flex;
		align-items: center;
		padding: 30rpx 0;
		border-bottom: 1rpx solid #f2f2f2;

		&:last-of-type {
			border-bottom: none;
		}

		.name {
			width: 140rpx;
			font-size: 28rpx;
			color: #333;
			flex-shrink: 0;
		}

		.ipt {
			flex: 1;
			min-width: 0;
		}
	}

	.save-wrap {
		padding: 40rpx 0 50rpx;
	}
</style>
