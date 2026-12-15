<template>
	<u-popup :show="show" mode="bottom" :closeable="true" :safe-area-inset-bottom="true" @close="$emit('close')">
		<view class="refund-popup">
			<view class="popup-title">申请退款</view>
			<scroll-view scroll-y class="reason-scroll">
				<view class="reason" v-for="r in reasons" :key="r.code" @click="selectReason(r)">
					<text class="reason-name">{{ r.name }}</text>
					<u-icon :name="reasonCode === r.code ? 'checkmark-circle-fill' : 'checkmark-circle'"
						:color="reasonCode === r.code ? '#63be72' : '#ccc'" size="20"></u-icon>
				</view>
				<view class="custom-box" v-if="isCustom">
					<u--textarea v-model="customReason" placeholder="请填写退款原因（必填）" maxlength="100" height="140" count></u--textarea>
				</view>
			</scroll-view>
			<view class="popup-btn" @click="submit">提交申请</view>
		</view>
	</u-popup>
</template>

<script>
	import { toast } from '../common/js/function'

	const DEFAULT_REASONS = [
		{ code: 1, name: '计划有变，不想要了' },
		{ code: 2, name: '买错了/买多了/买少了' },
		{ code: 3, name: '选错送达时间' },
		{ code: 4, name: '填错收货信息（地址/手机号/联系人）' },
		{ code: 5, name: '商家缺货/无法提供服务' },
		{ code: 6, name: '配送太慢，不要了' },
		{ code: 7, name: '商品与描述不符（缺斤少两、图片不符等）' },
		{ code: 8, name: '商品质量有问题' },
		{ code: 9, name: '商品包装损坏、漏撒等' },
		{ code: 10, name: '未收到商品却显示已送达' },
		{ code: 11, name: '7天无理由退货' },
		{ code: 12, name: '其他（请填写原因）', custom: true }
	]

	export default {
		name: 'RefundPopup',
		props: {
			show: {
				type: Boolean,
				default: false
			},
			oid: {
				type: String,
				default: ''
			}
		},
		data() {
			return {
				reasons: DEFAULT_REASONS,
				reasonCode: 1,
				customReason: '',
				submitting: false,
				loaded: false
			}
		},
		computed: {
			isCustom() {
				const current = this.reasons.find(r => r.code === this.reasonCode)
				return !!(current && current.custom) || this.reasonCode === 12
			}
		},
		watch: {
			show(value) {
				if(value){
					this.reasonCode = 1
					this.customReason = ''
					if(!this.loaded) this.loadReasons()
				}
			}
		},
		methods: {
			loadReasons() {
				this.webapi.get('refund/reasons').then(res => {
					if (res.code !== 0) return
					const data = res.data || {}
					const raw = Array.isArray(data) ? data : (data.list || [])
					if (!raw.length) return
					this.reasons = raw.map((item, index) => {
						const code = item.code !== undefined ? Number(item.code) : (item.id !== undefined ? Number(item.id) : index + 1)
						return {
							code,
							name: item.label || item.name || item.reason || item.title || '',
							custom: !!item.custom || code === 12
						}
					})
					this.loaded = true
				})
			},
			selectReason(reason) {
				this.reasonCode = reason.code
				if(!reason.custom && reason.code !== 12){
					this.customReason = ''
				}
			},
			submit() {
				if(this.submitting) return
				if(this.isCustom && !this.customReason.trim()){
					return toast('请填写退款原因')
				}
				this.submitting = true
				this.webapi.post('refund/apply', {
					oid: this.oid,
					reason_code: this.reasonCode,
					reason: this.isCustom ? this.customReason.trim() : '',
					pictures: []
				}).then(res => {
					this.submitting = false
					if(res.code !== 0){
						return toast(res.msg || res.errmsg || '提交失败')
					}
					toast(res.msg || '退款申请已提交')
					this.$emit('success', res)
					this.$emit('close')
				}).catch(() => {
					this.submitting = false
				})
			}
		}
	}
</script>

<style lang="scss" scoped>
	.refund-popup {
		padding: 24rpx 0 20rpx;
	}

	.popup-title {
		text-align: center;
		font-size: 32rpx;
		font-weight: 600;
		padding-bottom: 20rpx;
	}

	.reason-scroll {
		max-height: 60vh;
		padding: 0 24rpx;
		box-sizing: border-box;
	}

	.reason {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 26rpx 0;
		font-size: 28rpx;
		color: #333;

		& + .reason {
			border-top: 1rpx solid #f5f5f5;
		}
	}

	.custom-box {
		padding: 10rpx 0 20rpx;
	}

	.popup-btn {
		margin: 20rpx 24rpx 0;
		height: 84rpx;
		line-height: 84rpx;
		text-align: center;
		border-radius: 42rpx;
		background: linear-gradient(90deg, #63be72, #4caf5d);
		color: #fff;
		font-size: 30rpx;
		font-weight: 600;
	}
</style>
