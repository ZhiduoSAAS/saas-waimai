<template>
	<view>

		<u-popup :show="show" :closeable='true' @close='close'>
			<view class="address-popup">
				<view class="address-title">选择收货地址</view>
				<scroll-view style="height: calc(100% - 90px) " scroll-y="true">
					<view class="address-item" v-for="(res,i) in list" @click="select(res.id)" :key="i">
						<view class="icon">
							<view :class="aid==res.id?'check':'uncheck'" ></view>
						</view>
						<view class="info">
							<view class="name">
								{{res.gps_name}} {{res.plate}}
							</view>
							<view class="tel">
								{{res.nick}} {{sexs[res.sex]}}  {{res.mobile}} 
							</view>
						</view>
						<view class="op" @click.stop="edit(res.id)">
							<u-icon name='edit-pen' size="20"></u-icon>
						</view>
					</view>
				</scroll-view>
				<navigator url="/pages/user/address/edit" style="display: flex;justify-content: center;padding:20rpx;font-size:28rpx;border-radius: 5px;background: #63be72;color: #fff;align-items: center;">
					新增收货地址
				</navigator>
			</view>
		</u-popup>
	</view>
</template>

<script>
	export default {
		name: "UserAddress",
		props: {
			show: {
				type: Boolean,
				default: false
			},
			aid: {
				type: Number,
				default: 0
			}
		},
		watch: {
			show(n,o){
				if(n){
					this.init();
				}
			}
		},
		data() {
			return {
				list:[],sexs:['','先生','女士'],
			};
		},
		methods: {
			init(){
				this.webapi.get("user/address").then(res=>{
					if(res.code==0){
						this.list=res.list
					}
				})
			},
			close() {
				this.$emit('close');
			},
			edit(id){
				this.$emit('edit',id);
				
			},
			select(id){
				this.$emit('select',id);
			}
		}
	}
</script>

<style lang="scss">
	.address-popup {
		height: calc(100vh * 0.7);
		position: relative;
		padding: 0 20rpx;
		font-size: 13px;
		margin-bottom: env(safe-area-inset-bottom);
		.address-title{text-align: center;font-size: 36rpx;color: #555;padding:20rpx 0;}
		.address-item{
			display: flex;justify-content: space-between;border-bottom: 1px solid #f0f0f0;padding:20rpx 0;cursor: pointer;
			.icon,.op{width: 60rpx;display: flex;justify-content: center;align-items: center;}
			.icon{
				.uncheck,.check{border: 1px solid #888; border-radius: 50%;width: 30rpx;height: 30rpx;}
				.check{border: 1px solid #63be72; position: relative;}
				.check::before{content: '';width:24rpx;height: 24rpx;border-radius:50%;display: block;background-color: #63be72;top:4rpx;position: absolute;left: 4rpx;}
			}
			.info{width: calc(100% - 120rpx);font-size:15px;padding:0 10rpx;
				.name{font-weight: 600; white-space: nowrap;  overflow: hidden;  text-overflow: ellipsis;margin-bottom:6rpx;}
				.tel{color: #555;}
			}
		}
	}
</style>