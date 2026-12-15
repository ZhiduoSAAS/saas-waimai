<template>
	<view class="page">
		<service-notify />
		<!-- 汇总 -->
		<view class="summary">
			<view class="summary-item">
				<view class="num">{{ doneCount }}</view>
				<view class="label">已开票（张）</view>
			</view>
			<view class="summary-line"></view>
			<view class="summary-item">
				<view class="num">￥{{ doneAmount }}</view>
				<view class="label">开票金额</view>
			</view>
		</view>

		<!-- 筛选 -->
		<view class="tabs">
			<view class="tab" v-for="(t,i) in tabs" :key="i" :class="{ active: tab === t.value }" @click="tab = t.value">
				{{ t.label }}
			</view>
		</view>

		<!-- 开票记录 -->
		<view class="list" v-if="filtered.length">
			<view class="record" v-for="(item,i) in filtered" :key="i" @click="openDetail(item)">
				<view class="record-head">
					<view class="record-title">{{ item.title }}</view>
					<view class="status" :class="statusClass(item.status_code)">{{ item.status }}</view>
				</view>
				<view class="record-row">
					<text class="label">订单号</text>
					<text class="value">{{ item.order }}</text>
				</view>
				<view class="record-row">
					<text class="label">开票金额</text>
					<text class="value amount">￥{{ item.amount }}</text>
				</view>
				<view class="record-row">
					<text class="label">申请时间</text>
					<text class="value">{{ item.time }}</text>
				</view>
				<view class="record-foot" v-if="item.email">
					<text class="label">电子发票接收邮箱</text>
					<text class="value">{{ item.email }}</text>
				</view>
			</view>
		</view>

		<!-- 空状态 -->
		<view class="empty" v-else>
			<u-icon name="file-text" size="60" color="#ddd"></u-icon>
			<view class="empty-title">暂无开票记录</view>
			<view class="empty-tip">订单完成后，可在「我的订单 - 订单详情」中申请开票</view>
		</view>

		<view class="tips" v-if="help">
			<view class="tips-title">开票说明</view>
			<view class="tips-item" v-for="(line, i) in helpLines" :key="i">{{ line }}</view>
		</view>

		<!-- 详情弹层 -->
		<u-popup :show="showDetail" mode="bottom" round="20" @close="showDetail = false">
			<view class="popup" v-if="current">
				<view class="popup-title">开票详情</view>
				<view class="popup-row">
					<text class="label">发票抬头</text>
					<text class="value">{{ current.title }}</text>
				</view>
				<view class="popup-row">
					<text class="label">抬头类型</text>
					<text class="value">{{ current.type }}</text>
				</view>
				<view class="popup-row" v-if="current.tax_no">
					<text class="label">税号</text>
					<text class="value">{{ current.tax_no }}</text>
				</view>
				<view class="popup-row">
					<text class="label">订单号</text>
					<text class="value">{{ current.order }}</text>
				</view>
				<view class="popup-row">
					<text class="label">开票金额</text>
					<text class="value amount">￥{{ current.amount }}</text>
				</view>
				<view class="popup-row">
					<text class="label">申请时间</text>
					<text class="value">{{ current.time }}</text>
				</view>
				<view class="popup-row">
					<text class="label">开票状态</text>
					<text class="value" :class="statusClass(current.status_code)">{{ current.status }}</text>
				</view>
				<view class="popup-row" v-if="current.reject_reason">
					<text class="label">驳回原因</text>
					<text class="value">{{ current.reject_reason }}</text>
				</view>
				<view class="popup-btn" @click="showDetail = false">我知道了</view>
			</view>
		</u-popup>
	</view>
</template>

<script>
	export default {
		data() {
			return {
				tab: 'all',
				tabs: [
					{ label: '全部', value: 'all' },
					{ label: '开票中', value: 'pending' },
					{ label: '已开票', value: 'done' }
				],
				showDetail: false,
				current: null,
				records: [],
				help: ''
			}
		},
		computed: {
			doneRecords() {
				return this.records.filter(r => r.status_code === 2 || r.status_code === 6)
			},
			doneCount() {
				return this.doneRecords.length
			},
			doneAmount() {
				const total = this.doneRecords.reduce((sum, r) => sum + Number(r.amount || 0), 0)
				return total.toFixed(2)
			},
			filtered() {
				if (this.tab === 'all') return this.records
				if (this.tab === 'pending') {
					return this.records.filter(r => [0, 1, 5].indexOf(r.status_code) >= 0)
				}
				return this.doneRecords
			},
			helpLines() {
				return String(this.help || '').split('\n').map(line => line.trim()).filter(Boolean)
			}
		},
		onShow() {
			this.load()
		},
		methods: {
			async load() {
				const [list, help] = await Promise.all([
					this.webapi.get('invoice/list'),
					this.webapi.get('invoice/help')
				])
				if (list.code === 0) this.records = (list.data && list.data.list) || []
				if (help.code === 0) this.help = (help.data && help.data.info) || ''
			},
			openDetail(item) {
				this.current = item
				this.showDetail = true
			},
			statusClass(code) {
				if (code === 2 || code === 6) return 'done'
				if (code === 0 || code === 1 || code === 5) return 'pending'
				return 'fail'
			}
		}
	}
</script>

<style lang="scss">
	page {
		background: #F7F8FA;
	}

	.page {
		padding: 24rpx;
		min-height: 100vh;
	}

	.summary {
		display: flex;
		align-items: center;
		background: linear-gradient(135deg, #6fd07f, #4caf5d);
		border-radius: 20rpx;
		padding: 36rpx 0;
		color: #fff;

		.summary-item {
			flex: 1;
			text-align: center;
		}

		.num {
			font-size: 40rpx;
			font-weight: 600;
		}

		.label {
			margin-top: 10rpx;
			font-size: 24rpx;
			opacity: .9;
		}

		.summary-line {
			width: 1rpx;
			height: 56rpx;
			background: rgba(255, 255, 255, .35);
		}
	}

	.tabs {
		display: flex;
		margin-top: 24rpx;

		.tab {
			flex: 1;
			text-align: center;
			padding: 16rpx 0;
			font-size: 26rpx;
			color: #666;
			background: #fff;

			&:first-child {
				border-radius: 16rpx 0 0 16rpx;
			}

			&:last-child {
				border-radius: 0 16rpx 16rpx 0;
			}

			&.active {
				color: #4caf5d;
				font-weight: 600;
				background: #EAF7EC;
			}
		}
	}

	.list {
		margin-top: 20rpx;
	}

	.record {
		background: #fff;
		border-radius: 20rpx;
		padding: 26rpx 28rpx;
		margin-bottom: 20rpx;

		.record-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding-bottom: 18rpx;
			border-bottom: 1rpx solid #f5f5f5;
		}

		.record-title {
			flex: 1;
			min-width: 0;
			font-size: 28rpx;
			font-weight: 600;
			color: #333;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.status {
			flex-shrink: 0;
			margin-left: 20rpx;
			font-size: 24rpx;

			&.done {
				color: #4caf5d;
			}

			&.pending {
				color: #FF8A00;
			}

			&.fail {
				color: #FF4746;
			}
		}

		.record-row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding-top: 16rpx;
			font-size: 26rpx;
		}

		.record-foot {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-top: 18rpx;
			padding-top: 18rpx;
			border-top: 1rpx dashed #eee;
			font-size: 24rpx;
		}

		.label {
			color: #999;
			flex-shrink: 0;
			margin-right: 20rpx;
		}

		.value {
			color: #666;
			text-align: right;
			word-break: break-all;

			&.amount {
				color: #FF4746;
				font-weight: 600;
			}
		}
	}

	.empty {
		padding: 120rpx 40rpx 60rpx;
		text-align: center;

		.empty-title {
			margin-top: 20rpx;
			font-size: 28rpx;
			color: #999;
		}

		.empty-tip {
			margin-top: 12rpx;
			font-size: 24rpx;
			color: #bbb;
			line-height: 1.6;
		}
	}

	.tips {
		background: #fff;
		border-radius: 20rpx;
		padding: 26rpx 28rpx;
		margin-top: 10rpx;

		.tips-title {
			font-size: 26rpx;
			color: #333;
			font-weight: 600;
			margin-bottom: 12rpx;
		}

		.tips-item {
			font-size: 22rpx;
			color: #999;
			line-height: 1.8;
		}
	}

	.popup {
		padding: 36rpx 32rpx calc(36rpx + env(safe-area-inset-bottom));

		.popup-title {
			text-align: center;
			font-size: 32rpx;
			font-weight: 600;
			color: #333;
			margin-bottom: 16rpx;
		}

		.popup-row {
			display: flex;
			align-items: flex-start;
			justify-content: space-between;
			padding: 18rpx 0;
			border-bottom: 1rpx solid #f7f7f7;
			font-size: 26rpx;

			.label {
				color: #999;
				flex-shrink: 0;
				margin-right: 20rpx;
			}

			.value {
				color: #333;
				text-align: right;
				word-break: break-all;

				&.amount {
					color: #FF4746;
					font-weight: 600;
				}

				&.done {
					color: #4caf5d;
				}

				&.pending {
					color: #FF8A00;
				}

				&.fail {
					color: #FF4746;
				}
			}
		}

		.popup-btn {
			margin-top: 36rpx;
			height: 80rpx;
			line-height: 80rpx;
			text-align: center;
			border-radius: 40rpx;
			background: #63be72;
			color: #fff;
			font-size: 28rpx;
		}
	}
</style>
