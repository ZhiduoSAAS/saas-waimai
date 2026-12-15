<template>
	<view class="pay">
		<u-popup :show="show" mode='center' :closeOnClickOverlay='false' round='10rpx'>
			<view class="pay-box">
				<view class="pay-title">支付方式 <uni-icons color='#999' class="close" @click="close" type="closeempty"
						size="22"></uni-icons></view>
				<view class="pay-value">支付金额：1000.00元</view>
				<u-radio-group v-model="type" placement="column" class="items">
					<view class="pay-item" @click="type='weixin'">
						<view class="name"><u-icon name='weixin-fill' size="30"></u-icon>微信支付</view>
						<u-radio name="weixin" activeColor='#63be72'>
						</u-radio>
					</view>
					<view class="pay-item" @click="type='balance'">
						<view class="name"><u-icon name='gift'  size="30"></u-icon>余额支付<view class="tag">可用余额：0.00</view></view>
						<u-radio name="balance" activeColor='#63be72'>
						</u-radio>
					</view>
				</u-radio-group>
				<view class="pay-btn" @click="pay">支付</view>
			</view>
		</u-popup>
	</view>
</template>

<script>
	export default {
		name: "Payment",
		props: {
			param: {
				type: Object,
				default: () => {}
			}
		},
		watch: {
			param(n, o) {
				if(n.oid==undefined){
					return false
				}
				this.load();
			}
		},
		data() {
			return {
				show: false,
				type:'weixin'
			};
		},
		methods: {
			load() {
				this.show = true;
			},
			close() {
				this.$emit('callback', {type:'close','msg':'用户关闭支付'});
				this.show = false
			},
			pay(){
				
			}
		}
	}
</script>

<style lang="less">
	.pay {
		.pay-box {
			width: 300px;
			min-height: 500rpx;
		}

		.pay-title {
			text-align: center;
			font-size: 32rpx;
			border-bottom: 1px solid #f0f0f0;
			line-height: 100rpx;
			position: relative;

			.close {
				position: absolute;
				right: 30rpx;
				top: 0rpx;
				cursor: pointer;
			}
		}

		.pay-value {
			font-weight: 800;
			font-size: 34rpx;
			text-align: center;
			line-height: 100rpx;
		}
		.items{font-size: 15px;}
		.pay-item{display: flex;align-items: center;justify-content: space-between;padding:20rpx 30rpx;cursor: pointer;
			.name{display: flex;align-items: center;
				.u-icon{margin-right: 10rpx;}
			}
			.tag{display: inline-block;color:#666;font-size:13px;padding-left: 10rpx;}
		}
		.pay-btn{background: #63be72;margin: 50rpx 20rpx;color: #fff;text-align: center;border-radius: 10rpx;line-height: 80rpx;font-size:30rpx;cursor: pointer;}

	}
</style>