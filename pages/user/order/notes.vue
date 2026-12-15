<template>
	<view class="app notes">
		<service-notify />
		<view class="tip">
			<u-alert description="请您确认内容，提交订单后建议联系客服修改哦~"></u-alert>
		</view>

		<view class="card">
			<u-textarea placeholder="请输入订单备注" v-model="d" :count="true" maxlength="100" height="200"></u-textarea>
		</view>

		<view class="card tags-card">
			<view class="tags-header">
				<text class="tags-title">快捷标签</text>
				<u-icon v-if="!edit" name="edit-pen-fill" label="编辑" size="14px" @click="edit = true"></u-icon>
				<u-icon v-else name="checkmark-circle" label="保存" size="14px" @click="edit = false"></u-icon>
			</view>
			<view class="tags">
				<u-tag text="标签" :closable="edit" borderColor="#ddd" :plain="true" color="#333"></u-tag>
			</view>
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
				d: '',
				edit: false,
			}
		},
		onLoad(e) {
			if (e.d) {
				this.d = e.d
			}
		},
		methods: {
			save() {
				uni.$emit('notesEvent', { context: this.d });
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
		margin-bottom: 24rpx;
	}

	.tags-header {
		display: flex;
		justify-content: space-between;
		align-items: center;

		.tags-title {
			font-size: 28rpx;
			font-weight: 600;
			color: #333;
		}
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		margin-top: 20rpx;
	}

	.save-wrap {
		padding: 30rpx 0 calc(20rpx + env(safe-area-inset-bottom));
	}
</style>
