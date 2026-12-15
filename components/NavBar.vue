<template>
	<view>
		<view class="nav-fixed">
			<view :style="{ height: statusBarHeight + 'px' }"></view>
			<view class="nav-bar">
				<view class="nav-left">
					<slot></slot>
				</view>
				<view class="nav-title">{{ title }}</view>
			</view>
		</view>
		<!-- 占位，避免固定导航遮挡内容 -->
		<view :style="{ height: navHeight + 'px' }"></view>
	</view>
</template>

<script>
	export default {
		name: 'NavBar',
		props: {
			title: {
				type: String,
				default: ''
			}
		},
		data() {
			let statusBarHeight = 20
			try {
				statusBarHeight = uni.getSystemInfoSync().statusBarHeight || 20
			} catch (e) {}
			return {
				statusBarHeight,
				navHeight: statusBarHeight + 44
			}
		}
	}
</script>

<style lang="scss" scoped>
	.nav-fixed {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 1000;
		background: #F8F8F8;
	}

	.nav-bar {
		height: 44px;
		display: flex;
		align-items: center;
		padding-left: 20rpx;
		position: relative;
		box-sizing: border-box;
	}

	.nav-left {
		display: flex;
		align-items: center;
		z-index: 1;
	}

	.nav-title {
		position: absolute;
		left: 0;
		right: 0;
		text-align: center;
		font-size: 32rpx;
		font-weight: 600;
		color: #000;
		pointer-events: none;
	}
</style>
