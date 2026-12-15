<template>
		<view class="good-like">
			<view class="line"></view>
			<view class="box">
				<view class="title"><u-icon :name="icon" style="margin-right:10rpx;"></u-icon>{{title}}</view>
			</view>
	</view>
</template>

<script>
	export default {
		name:"Goodslike",
		props:{
			title:{
				type:String,
				default:'您或许会喜欢'
			},
			icon:{
				type:String,
				default:'heart'
			}
		},
		data() {
			return {
				
			};
		}
	}
</script>

<style lang="less">
	.good-like{display: flex;justify-content: center;position: relative;height:50px;align-items: center;
		.line{background-color: #888;width:360rpx;position: absolute;height:2rpx;z-index:100;display: flex;align-items: center;}
		.box{width:230rpx;position: absolute;z-index: 101;
		.title{display: flex;justify-content: center;padding: 20rpx 0;color:#888;font-size: 13px;background: #F7F8FA;}}
	}
</style>