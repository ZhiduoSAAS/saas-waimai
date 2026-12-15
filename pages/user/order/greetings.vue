<template>
	<view class="app">
		<service-notify />
		<view class="tip">
			<u-alert description="请您确认内容，提交订单后建议联系客服修改哦~"></u-alert>
		</view>

		<view class="card">
			<u-textarea placeholder="请输入贺卡内容" v-model="d" :count="true" maxlength="100" height="200"></u-textarea>
		</view>

		<view class="save-wrap">
			<u-button color="#63be72" shape="circle" text="保存" @click="save"></u-button>
		</view>
	</view>
</template>

<script>
	export default {
		data() {
			return {
				d: ''
			}
		},
		onLoad(e) {
			if (e.d) {
				this.d = e.d ? e.d : ''
			}
		},
		methods: {
			save() {
				uni.$emit('greetingsEvent', { context: this.d });
				uni.navigateBack({
					delta: 1
				})
			}
		}
	}
</script>

<style lang="less">
	page {
		background: #F7F8FA;
	}

	.app {
		padding: 24rpx;
		font-size: 14px;
	}

	.tip {
		border-radius: 16rpx;
		overflow: hidden;
		margin-bottom: 24rpx;
	}

	.card {
		background: #fff;
		border-radius: 16rpx;
		padding: 24rpx;
	}

	.save-wrap {
		padding: 50rpx 0 calc(20rpx + env(safe-area-inset-bottom));
	}
</style>
