<template>
	<view class="page">
		<service-notify />
		<u-icon name="error-circle" size="56" color="#FF8A00"></u-icon>
		<view class="title">服务暂不可用</view>
		<view class="desc">{{ msg }}</view>
		<view class="btn" @click="retry">重新加载</view>
		<view class="link" @click="contactService">联系客服</view>
		<view class="env" v-if="showEnvSwitch">
			<view class="env-title">接口环境（当前：{{ envOptions[env].label }}）</view>
			<view class="env-list">
				<view v-for="(item, key) in envOptions" :key="key" class="env-item" :class="{ active: env === key }" @click="switchEnv(key)">
					{{ item.label }}
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { openOnlineService } from '../../common/js/service.js'
	import { API_ENVIRONMENTS, getApiEnv, setApiEnv, clearEnvStorage, isReleaseBuild } from '../../common/js/tenant.config.js'

	export default {
		data() {
			return {
				msg: '商户未开通或已停用',
				// 发行构建固定正式环境且不展示切换入口
				showEnvSwitch: !isReleaseBuild(),
				env: getApiEnv(),
				envOptions: API_ENVIRONMENTS
			}
		},
		onLoad(options) {
			if (options && options.msg) {
				this.msg = decodeURIComponent(options.msg)
			}
		},
		methods: {
			retry() {
				uni.reLaunch({ url: '/pages/index' })
			},
			contactService() {
				openOnlineService()
			},
			switchEnv(env) {
				if (!this.showEnvSwitch || env === this.env) return
				setApiEnv(env)
				this.env = env
				// 不同环境的登录态、品牌、门店等缓存不通用
				clearEnvStorage()
				uni.showToast({ title: '已切换为' + API_ENVIRONMENTS[env].label, icon: 'none' })
				setTimeout(() => {
					uni.reLaunch({ url: '/pages/index' })
				}, 600)
			}
		}
	}
</script>

<style lang="scss">
	page {
		background: #fff;
	}

	.page {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 0 80rpx;
		box-sizing: border-box;
	}

	.title {
		margin-top: 30rpx;
		font-size: 34rpx;
		font-weight: 600;
		color: #333;
	}

	.desc {
		margin-top: 14rpx;
		font-size: 26rpx;
		color: #999;
	}

	.btn {
		width: 100%;
		height: 84rpx;
		line-height: 84rpx;
		margin-top: 56rpx;
		border-radius: 42rpx;
		background: #63be72;
		color: #fff;
		font-size: 28rpx;
		text-align: center;
	}

	.link {
		margin-top: 28rpx;
		font-size: 26rpx;
		color: #888;
		padding: 10rpx 20rpx;
	}

	.env {
		margin-top: 48rpx;
		width: 100%;
		text-align: center;
	}

	.env-title {
		font-size: 24rpx;
		color: #999;
	}

	.env-list {
		display: flex;
		margin-top: 20rpx;
	}

	.env-item {
		flex: 1;
		height: 68rpx;
		line-height: 68rpx;
		margin: 0 10rpx;
		border: 2rpx solid #eee;
		border-radius: 12rpx;
		font-size: 26rpx;
		color: #666;
		background: #fff;

		&.active {
			border-color: #FF4746;
			background: #FFF5F4;
			color: #FF4746;
		}
	}
</style>
