<template>
	<view class="service-page">
		<service-notify />
		<view class="top-info" v-if="store.name">
			<image class="store-logo" :src="brand.logo" mode="aspectFill"></image>
			<view class="top-main">
				<view class="store-name">{{ store.name }}</view>
				<view class="store-tip">在线客服 · 有问题随时咨询</view>
			</view>
			<view class="phone-btn" @click="onCallService">
				<text class="zd-icon zd-phone"></text>
			</view>
		</view>

		<view v-if="!logged" class="login-box">
			<text class="login-tip">登录后即可联系客服</text>
			<view class="login-btn" @click="toLogin">去登录</view>
		</view>

		<scroll-view v-else class="msg-list" scroll-y :scroll-into-view="scrollIntoView"
			@scrolltoupper="loadOlder" upper-threshold="60">
			<view v-if="!messages.length && !loading" class="empty-tip">您好，请问有什么可以帮您？</view>
			<view v-for="m in messages" :key="m.id" :id="'msg-' + m.id" class="msg-row"
				:class="m.from === 'user' ? 'mine' : 'other'">
				<view class="msg-block">
					<view class="msg-line">
						<view class="avatar" :class="[m.from === 'user' ? 'mine-avatar' : 'other-avatar', (m.from !== 'user' && brand.logo) ? 'has-logo' : '']">
							<image v-if="m.from !== 'user' && brand.logo" class="avatar-img" :src="brand.logo" mode="aspectFit"></image>
							<text v-else>{{ avatarLetter(m) }}</text>
						</view>
						<view class="bubble" :class="bubbleClass(m)">
							<text v-if="m.recalled" class="recalled-text">消息已撤回</text>
							<rich-text v-else-if="m.type === 1 || m.type === 8" class="rich-text" :nodes="textNodes(m)"></rich-text>
							<image v-else-if="m.type === 2" class="image-msg" :src="m.body.original || m.body.thumbnail" mode="widthFix"
								@click="previewImage(m)"></image>
							<view v-else-if="m.type === 3" class="voice-msg" :class="{ playing: playingVoiceId === m.id }" @click="toggleVoice(m)">
								<text class="voice-icon">{{ playingVoiceId === m.id ? '❚❚' : '▶' }}</text>
								<text class="voice-duration">{{ voiceDuration(m) }}″</text>
							</view>
							<view v-else-if="m.type === 4" class="video-wrap">
								<video class="video-msg" :src="m.body.url" :poster="m.body.cover || ''" controls object-fit="cover"></video>
							</view>
							<view v-else-if="m.type === 5" class="msg-card" @click="openProduct(m)">
								<image class="card-cover" :src="m.body.img_url" mode="aspectFill"></image>
								<view class="card-main">
									<view class="card-title">{{ m.body.name || '商品' }}</view>
									<view class="card-price-line">
										<text class="price">￥{{ formatMoney(m.body.discount_price || m.body.price) }}</text>
										<text v-if="productOriginalPrice(m)" class="origin-price">￥{{ formatMoney(productOriginalPrice(m)) }}</text>
									</view>
								</view>
							</view>
							<view v-else-if="m.type === 6" class="msg-card order-card" @click="openOrder(m)">
								<view class="order-head">订单咨询</view>
								<view class="order-no">订单号：{{ m.body.oid }}</view>
								<view class="order-goods">
									<image v-if="m.body.url" class="card-cover" :src="m.body.url" mode="aspectFill"></image>
									<view class="card-main">
										<view class="card-title">{{ m.body.name || '订单' }}</view>
										<view class="card-price-line">
											<text class="price">￥{{ formatMoney(m.body.price) }}</text>
										</view>
										<view v-if="m.body.orderTime" class="order-time">下单时间 {{ m.body.orderTime }}</view>
									</view>
									<text class="order-arrow">›</text>
								</view>
							</view>
							<text v-else class="plain-text">{{ fallbackText(m) }}</text>
						</view>
					</view>
					<view v-if="metaText(m)" class="msg-meta">{{ metaText(m) }}</view>
				</view>
			</view>
		</scroll-view>

		<view v-if="logged" class="composer">
			<view v-if="pendingProduct" class="pending-product">
				<image class="pending-thumb" :src="pendingProduct.thumb" mode="aspectFill"></image>
				<view class="pending-info">
					<view class="pending-name">{{ pendingProduct.name }}</view>
					<view class="pending-price">
						￥{{ formatMoney(pendingProduct.price) }}
						<text v-if="pendingProduct.originalPrice" class="pending-origin">￥{{ formatMoney(pendingProduct.originalPrice) }}</text>
					</view>
				</view>
				<view class="pending-send" :class="{ disabled: sending }" @click="sendPendingProduct">发送商品</view>
			</view>
			<view v-if="pendingOrder" class="pending-product">
				<image v-if="pendingOrder.image" class="pending-thumb" :src="pendingOrder.image" mode="aspectFill"></image>
				<view v-else class="pending-thumb order-thumb-empty">单</view>
				<view class="pending-info">
					<view class="pending-name">{{ pendingOrder.name }}</view>
					<view class="pending-price">
						￥{{ formatMoney(pendingOrder.price) }}
						<text v-if="pendingOrder.stateText" class="pending-state">{{ pendingOrder.stateText }}</text>
					</view>
					<view class="pending-oid">订单号：{{ pendingOrder.oid }}</view>
				</view>
				<view class="pending-send" :class="{ disabled: sending }" @click="sendPendingOrder">发送订单</view>
			</view>
			<view class="input-row">
				<view class="icon-btn" @click="toggleEmoji">
					<text class="zd-icon zd-emoji icon-glyph" :class="{ active: showEmoji }"></text>
				</view>
				<input class="msg-input" v-model="inputText" confirm-type="send" :disabled="sending"
					@confirm="sendText" @focus="onInputFocus" placeholder="输入消息…" placeholder-class="msg-input-placeholder" />
				<view v-if="canSend" class="send-btn" @click="sendText">发送</view>
				<view class="icon-btn">
					<view class="voice-btn" :class="{ active: recording, cancel: voiceCancel }"
						@touchstart="onVoiceStart" @touchmove="onVoiceMove"
						@touchend="onVoiceEnd" @touchcancel="onVoiceCancel">
						<text class="zd-icon zd-mic"></text>
					</view>
				</view>
				<view class="icon-btn" @click="toggleTools">
					<text class="zd-icon zd-plusCircle icon-glyph" :class="{ active: showTools }"></text>
				</view>
			</view>

			<view v-if="showEmoji" class="emoji-panel">
				<scroll-view scroll-y class="emoji-scroll">
					<view class="emoji-grid">
						<view v-for="(item, index) in emojiList" :key="index" class="emoji-item" @click="sendEmoji(item)">
							<image class="emoji-img" :src="item.url" mode="aspectFit"></image>
						</view>
					</view>
				</scroll-view>
			</view>

			<view v-if="showTools" class="tool-panel">
				<view v-for="item in tools" :key="item.key" class="tool-item" @click="onTool(item.key)">
					<view class="tool-icon">
						<text class="zd-icon" :class="item.icon"></text>
					</view>
					<text class="tool-label">{{ item.label }}</text>
				</view>
			</view>
		</view>

		<view v-if="recording" class="voice-hint">
			<view class="voice-hint-wave" :class="{ cancel: voiceCancel }">
				<text class="zd-icon zd-mic"></text>
			</view>
			<text class="voice-hint-text">{{ voiceCancel ? '松开手指，取消发送' : '手指上滑，取消发送' }}</text>
			<text class="voice-hint-time">{{ recordTimeText }}″</text>
		</view>

		<view v-if="productPicker" class="sheet-mask" @click="productPicker = false">
			<view class="sheet" @click.stop>
				<view class="sheet-head">
					<text class="sheet-title">发送商品</text>
					<text class="sheet-close" @click="productPicker = false">×</text>
				</view>
				<input class="sheet-search" v-model="productKeyword" placeholder="搜索商品名称" />
				<scroll-view scroll-y class="sheet-list">
					<view v-if="productLoading" class="sheet-empty">加载中...</view>
					<view v-else-if="!filteredProducts.length" class="sheet-empty">暂无可发送商品</view>
					<view v-else v-for="p in filteredProducts" :key="p.id" class="sheet-item" @click="sendProduct(p)">
						<image class="sheet-thumb" :src="p.thumb" mode="aspectFill"></image>
						<view class="sheet-info">
							<view class="sheet-name">{{ p.name }}</view>
							<view class="sheet-price">￥{{ productPrice(p) }}</view>
						</view>
					</view>
				</scroll-view>
			</view>
		</view>

		<view v-if="orderPicker" class="sheet-mask" @click="orderPicker = false">
			<view class="sheet" @click.stop>
				<view class="sheet-head">
					<text class="sheet-title">发送订单</text>
					<text class="sheet-close" @click="orderPicker = false">×</text>
				</view>
				<scroll-view scroll-y class="sheet-list">
					<view v-if="orderLoading" class="sheet-empty">加载中...</view>
					<view v-else-if="!orders.length" class="sheet-empty">暂无订单</view>
					<view v-else v-for="o in orders" :key="o.oid" class="sheet-item order-item" @click="sendOrder(o)">
						<image v-if="o.image" class="sheet-thumb" :src="o.image" mode="aspectFill"></image>
						<view v-else class="sheet-thumb order-thumb-empty">单</view>
						<view class="sheet-info">
							<view class="sheet-name">{{ o.name || '订单' }} {{ o.summary }}</view>
							<view class="sheet-meta">{{ o.state_text }} · ￥{{ formatMoney(o.total) }}</view>
							<view class="sheet-oid">{{ o.oid }}</view>
						</view>
					</view>
				</scroll-view>
			</view>
		</view>
	</view>
</template>

<script>
	import { cachedBrand, loadBrand } from '@/common/js/brand.js'
	import { callService } from '@/common/js/service.js'
	import { EMOJI_LIST, renderEmojiNodes } from '@/common/js/emoji.js'
	import { uploadMedia } from '@/common/js/upload.js'
	import {
		stopImSocket,
		onImEvent,
		offImEvent,
		imOpen,
		imMessages,
		imSend,
		imRead,
		imOrders
	} from '@/common/js/service-im.js'

	export default {
		data() {
			return {
				brand: cachedBrand(),
				store: uni.getStorageSync('uni.store') || {},
				storeId: 0,
				sessionId: 0,
				logged: false,
				inited: false,
				loading: false,
				loadingOlder: false,
				messages: [],
				lastId: 0,
				oldestId: 0,
				hasOlder: false,
				inputText: '',
				sending: false,
				scrollIntoView: '',
				socketBound: false,
				showTools: false,
				showEmoji: false,
				emojiList: EMOJI_LIST,
				tools: [
					{ key: 'photo', label: '照片', icon: 'zd-album' },
					{ key: 'camera', label: '相机', icon: 'zd-camera' },
					{ key: 'video', label: '视频', icon: 'zd-play' },
					{ key: 'goods', label: '商品', icon: 'zd-goods' },
					{ key: 'order', label: '订单', icon: 'zd-order' }
				],
				recording: false,
				voicePressing: false,
				voiceCancel: false,
				voiceStartY: 0,
				recordSeconds: 0,
				recordTimer: null,
				recordCancel: false,
				recorder: null,
				playingVoiceId: '',
				voiceAudio: null,
				productPicker: false,
				productLoading: false,
				productLoadedStoreId: 0,
				products: [],
				productKeyword: '',
				orderPicker: false,
				orderLoading: false,
				orders: [],
				pendingPid: 0,
				pendingProduct: null,
				pendingProductLoading: false,
				pendingOid: '',
				pendingOrder: null,
				pendingOrderLoading: false,
				destroyed: false
			}
		},
		computed: {
			canSend() {
				return !this.sending && !!String(this.inputText || '').trim()
			},
			recordTimeText() {
				const total = Math.max(0, Number(this.recordSeconds) || 0)
				const minute = String(Math.floor(total / 60)).padStart(2, '0')
				const second = String(total % 60).padStart(2, '0')
				return minute + ':' + second
			},
			filteredProducts() {
				const keyword = String(this.productKeyword || '').trim().toLowerCase()
				if (!keyword) return this.products
				return this.products.filter(p => String(p.name || '').toLowerCase().indexOf(keyword) >= 0)
			}
		},
		onLoad(options) {
			if (options && options.pid) {
				this.pendingPid = Number(options.pid) || 0
			}
			if (options && options.oid) {
				this.pendingOid = decodeURIComponent(String(options.oid))
			}
			loadBrand().then(brand => {
				if (!this.destroyed) this.brand = brand
			})
			this.bindRecorder()
		},
		async onShow() {
			this.destroyed = false
			this.bindSocket()
			await this.initPage()
		},
		onHide() {
			this.unbindSocket()
			this.stopVoice()
			if (this.recording) this.cancelRecord()
		},
		onUnload() {
			this.destroyed = true
			this.unbindSocket()
			this.stopVoice()
			this.stopRecordTimer()
			if (this.recording && this.recorder) {
				this.recordCancel = true
				try { this.recorder.stop() } catch (e) {}
			}
		},
		methods: {
			toLogin() {
				uni.navigateTo({ url: '/pages/user/account/login' })
			},
			onCallService() {
				callService()
			},
			async initPage() {
				const logged = await this.webapi.checkLogin(true)
				if (this.destroyed) return
				this.logged = logged
				if (!logged) {
					stopImSocket()
					return
				}
				let store = uni.getStorageSync('uni.store') || {}
				if (!store.store_id) {
					store = await this.webapi.ensureStore() || uni.getStorageSync('uni.store') || {}
				}
				if (this.destroyed) return
				this.store = store || {}
				const storeId = Number(this.store.store_id) || 0
				if (!storeId) {
					uni.showToast({ title: '请先选择门店', icon: 'none' })
					return
				}
				this.loadPendingProduct()
				this.loadPendingOrder()
				if (this.inited && this.storeId === storeId) {
					await this.syncAfter()
					return
				}
				this.inited = false
				this.storeId = storeId
				this.sessionId = 0
				this.messages = []
				this.lastId = 0
				this.oldestId = 0
				this.hasOlder = false
				try {
					const data = await imOpen(storeId)
					if (this.destroyed) return
					if (data && data.store) {
						this.store = Object.assign({}, this.store, data.store)
						uni.setStorageSync('uni.store', this.store)
					}
					this.sessionId = Number(data && data.session_id) || 0
				} catch (e) {
					uni.showToast({ title: (e && e.message) || '客服连接失败', icon: 'none' })
					return
				}
				this.setTitle()
				await this.loadInitial()
				if (this.destroyed) return
				this.inited = true
			},
			bindSocket() {
				if (this.socketBound) return
				this.socketBound = true
				onImEvent('waimai:message', this.onSocketMessage)
				onImEvent('socket:ready', this.onSocketReady)
			},
			unbindSocket() {
				if (!this.socketBound) return
				this.socketBound = false
				offImEvent('waimai:message', this.onSocketMessage)
				offImEvent('socket:ready', this.onSocketReady)
			},
			onSocketReady() {
				if (this.inited) this.syncAfter()
			},
			onSocketMessage(payload) {
				if (!payload || !payload.message) return
				const sessionID = Number(payload.session_id) || 0
				if (this.sessionId && sessionID && sessionID !== Number(this.sessionId)) return
				const msg = this.normalizeMessage(payload.message)
				if (!msg.id) return
				const existed = this.messages.some(m => m.id === msg.id)
				this.appendMessage(msg)
				if (!existed && msg.from === 'service') {
					this.markRead()
					this.scrollToBottom()
				}
			},
			setTitle() {
				uni.setNavigationBarTitle({ title: this.store.name || '在线客服' })
			},
			normalizeMessage(msg) {
				const value = Object.assign({}, msg || {})
				value.id = Number(value.id) || 0
				value.type = Number(value.type) || 0
				value.from = value.from === 'service' ? 'service' : 'user'
				value.body = value.body && typeof value.body === 'object' ? value.body : {}
				value.created_at = value.created_at || value.msg_at || ''
				value.recalled = !!value.recalled || Number(value.msg_status) === 2
				return value
			},
			async loadInitial() {
				this.loading = true
				try {
					const data = await imMessages(this.storeId, { mode: 'latest', limit: 30 })
					if (this.destroyed) return
					const list = ((data && data.list) || []).map(this.normalizeMessage)
					this.messages = list
					this.hasOlder = !!(data && data.has_more)
					this.oldestId = list.length ? list[0].id : 0
					this.lastId = Number(data && data.last_id) || (list.length ? list[list.length - 1].id : 0)
					if (list.some(m => m.from === 'service')) this.markRead()
					this.scrollToBottom()
				} catch (e) {
				} finally {
					this.loading = false
				}
			},
			async syncAfter() {
				if (!this.storeId || !this.logged || this.destroyed) return
				try {
					const data = await imMessages(this.storeId, { mode: 'after', cursor: this.lastId, limit: 30 })
					if (this.destroyed) return
					const list = ((data && data.list) || []).map(this.normalizeMessage)
					const known = new Set(this.messages.map(m => m.id))
					const fresh = list.filter(m => !known.has(m.id))
					if (!fresh.length) return
					this.messages = this.messages.concat(fresh)
					this.lastId = Math.max(this.lastId, Number(data && data.last_id) || 0, fresh[fresh.length - 1].id)
					if (fresh.some(m => m.from === 'service')) {
						this.markRead()
						this.scrollToBottom()
					}
				} catch (e) {}
			},
			async loadOlder() {
				if (!this.hasOlder || this.loadingOlder || this.loading || !this.oldestId) return
				this.loadingOlder = true
				try {
					const data = await imMessages(this.storeId, { mode: 'before', cursor: this.oldestId, limit: 30 })
					if (this.destroyed) return
					const list = ((data && data.list) || []).map(this.normalizeMessage)
					const known = new Set(this.messages.map(m => m.id))
					const older = list.filter(m => !known.has(m.id))
					if (older.length) {
						this.messages = older.concat(this.messages)
						this.oldestId = this.messages[0].id
					}
					this.hasOlder = !!(data && data.has_more)
				} catch (e) {
				} finally {
					this.loadingOlder = false
				}
			},
			markRead() {
				if (!this.storeId || !this.lastId) return
				imRead(this.storeId, this.lastId).catch(() => {})
			},
			scrollToBottom() {
				const list = this.messages
				if (!list.length) return
				const lastId = list[list.length - 1].id
				this.scrollIntoView = ''
				this.$nextTick(() => {
					if (!this.destroyed) this.scrollIntoView = 'msg-' + lastId
				})
			},
			appendMessage(msg) {
				const normalized = this.normalizeMessage(msg)
				if (!this.messages.some(m => m.id === normalized.id)) {
					this.messages.push(normalized)
				}
				if (normalized.id > this.lastId) this.lastId = normalized.id
				this.scrollToBottom()
			},
			async sendPayload(payload) {
				if (this.sending || !this.storeId) return false
				this.sending = true
				try {
					const data = await imSend(this.storeId, payload || {})
					if (data && data.message) this.appendMessage(data.message)
					this.markRead()
					return true
				} catch (e) {
					uni.showToast({ title: (e && e.message) || '发送失败', icon: 'none' })
					return false
				} finally {
					this.sending = false
				}
			},
			async sendText() {
				const text = String(this.inputText || '').trim()
				if (!text || this.sending) return
				const ok = await this.sendPayload({ type: 1, text })
				if (ok) this.inputText = ''
			},
			onInputFocus() {
				this.showEmoji = false
				this.showTools = false
			},
			toggleEmoji() {
				this.showEmoji = !this.showEmoji
				if (this.showEmoji) {
					this.showTools = false
				}
			},
			toggleTools() {
				this.showTools = !this.showTools
				if (this.showTools) {
					this.showEmoji = false
				}
			},
			onTool(key) {
				this.showTools = false
				this.showEmoji = false
				switch (key) {
					case 'photo':
						this.pickImage('album')
						break
					case 'camera':
						this.pickImage('camera')
						break
					case 'video':
						this.pickVideo()
						break
					case 'goods':
						this.openProducts()
						break
					case 'order':
						this.openOrders()
						break
				}
			},
			sendEmoji(item) {
				if (!item) return
				this.showEmoji = false
				this.showTools = false
				this.sendPayload({ type: 8, text: '[' + item.name + ']' })
			},
			pickImage(source) {
				this.showTools = false
				this.showEmoji = false
				const sourceType = source === 'camera' ? ['camera'] : ['album']
				uni.chooseImage({
					count: 1,
					sizeType: ['compressed'],
					sourceType,
					success: async (res) => {
						const path = res.tempFilePaths && res.tempFilePaths[0]
						if (!path) return
						let width = 0
						let height = 0
						try {
							const info = await this.getImageInfo(path)
							width = Number(info.width) || 0
							height = Number(info.height) || 0
						} catch (e) {}
						uni.showLoading({ title: '发送中...', mask: true })
						try {
							const url = await uploadMedia(path, 'jpg')
							await this.sendPayload({ type: 2, url, width, height })
						} catch (e) {
							uni.showToast({ title: (e && e.message) || '图片发送失败', icon: 'none' })
						} finally {
							uni.hideLoading()
						}
					}
				})
			},
			getImageInfo(path) {
				return new Promise((resolve, reject) => {
					uni.getImageInfo({ src: path, success: resolve, fail: reject })
				})
			},
			pickVideo() {
				this.showTools = false
				this.showEmoji = false
				uni.chooseVideo({
					sourceType: ['album', 'camera'],
					compressed: true,
					maxDuration: 60,
					success: async (res) => {
						if (!res || !res.tempFilePath) return
						uni.showLoading({ title: '发送中...', mask: true })
						try {
							const url = await uploadMedia(res.tempFilePath, 'mp4')
							let cover = ''
							if (res.thumbTempFilePath) {
								try {
									cover = await uploadMedia(res.thumbTempFilePath, 'jpg')
								} catch (e) {}
							}
							const duration = Math.max(1, Math.round(Number(res.duration) || 0))
							await this.sendPayload({ type: 4, url, cover, duration })
						} catch (e) {
							uni.showToast({ title: (e && e.message) || '视频发送失败', icon: 'none' })
						} finally {
							uni.hideLoading()
						}
					}
				})
			},
			bindRecorder() {
				if (typeof uni.getRecorderManager !== 'function') return
				const recorder = uni.getRecorderManager()
				this.recorder = recorder
				recorder.onStart(() => {
					if (this.destroyed) return
					this.recording = true
					this.recordSeconds = 0
					this.startRecordTimer()
					// 还没松手就结束了（极短触碰），按取消处理
					if (!this.voicePressing) {
						this.recordCancel = true
						try { this.recorder.stop() } catch (e) {}
					}
				})
				recorder.onStop(async (res) => {
					if (this.destroyed) return
					const cancelled = this.recordCancel
					this.recordCancel = false
					this.voicePressing = false
					this.voiceCancel = false
					const rawSeconds = Number(res && res.duration || 0) / 1000
					const seconds = Math.round(rawSeconds || this.recordSeconds)
					this.stopRecordTimer()
					this.recording = false
					if (cancelled) return
					if (seconds < 1) {
						uni.showToast({ title: '说话时间太短', icon: 'none' })
						return
					}
					uni.showLoading({ title: '发送中...', mask: true })
					try {
						const url = await uploadMedia(res.tempFilePath, 'mp3')
						const duration = Math.min(60, Math.max(1, seconds))
						await this.sendPayload({ type: 3, url, duration })
					} catch (e) {
						uni.showToast({ title: (e && e.message) || '语音发送失败', icon: 'none' })
					} finally {
						uni.hideLoading()
					}
				})
				recorder.onError((err) => {
					if (this.destroyed) return
					this.stopRecordTimer()
					this.recording = false
					this.recordCancel = false
					this.voicePressing = false
					this.voiceCancel = false
					uni.showToast({ title: (err && err.errMsg) || '录音失败', icon: 'none' })
				})
			},
			onVoiceStart(e) {
				if (this.sending || this.recording || this.voicePressing) return
				this.showTools = false
				this.showEmoji = false
				if (!this.recorder) {
					uni.showToast({ title: '当前环境不支持录音', icon: 'none' })
					return
				}
				const touch = (e && e.touches && e.touches[0]) || {}
				this.voiceStartY = Number(touch.clientY || touch.pageY || 0)
				this.voicePressing = true
				this.voiceCancel = false
				this.recordCancel = false
				this.recordSeconds = 0
				try {
					this.recorder.start({
						duration: 60000,
						sampleRate: 16000,
						numberOfChannels: 1,
						encodeBitRate: 48000,
						format: 'mp3'
					})
				} catch (e) {
					this.voicePressing = false
					uni.showToast({ title: '录音失败', icon: 'none' })
				}
			},
			onVoiceMove(e) {
				if (!this.voicePressing) return
				const touch = e && e.touches && e.touches[0]
				if (!touch) return
				const currentY = Number(touch.clientY || touch.pageY || 0)
				if (this.voiceStartY - currentY > 50) {
					this.voiceCancel = true
				} else if (currentY >= this.voiceStartY - 50) {
					this.voiceCancel = false
				}
			},
			onVoiceEnd() {
				if (!this.voicePressing) return
				this.voicePressing = false
				if (!this.recording) {
					this.recordCancel = true
					return
				}
				if (this.voiceCancel) {
					this.cancelRecord()
					return
				}
				if (this.recordSeconds < 1) {
					this.cancelRecord()
					uni.showToast({ title: '说话时间太短', icon: 'none' })
					return
				}
				this.finishRecord()
			},
			onVoiceCancel() {
				this.voicePressing = false
				if (this.recording) {
					this.cancelRecord()
				} else {
					this.recordCancel = true
				}
			},
			finishRecord() {
				if (!this.recording || !this.recorder) return
				this.recordCancel = false
				try { this.recorder.stop() } catch (e) {}
			},
			cancelRecord() {
				if (!this.recording) return
				this.recordCancel = true
				this.stopRecordTimer()
				this.recording = false
				this.voiceCancel = false
				try { this.recorder && this.recorder.stop() } catch (e) {}
			},
			startRecordTimer() {
				this.stopRecordTimer()
				this.recordTimer = setInterval(() => {
					if (this.destroyed) return
					this.recordSeconds = Math.min(60, this.recordSeconds + 1)
				}, 1000)
			},
			stopRecordTimer() {
				if (this.recordTimer) clearInterval(this.recordTimer)
				this.recordTimer = null
			},
			openProducts() {
				this.showTools = false
				this.showEmoji = false
				this.productPicker = true
				if (this.productLoadedStoreId === this.storeId && this.products.length) return
				this.productLoading = true
				this.webapi.post('product/list', { store_id: this.storeId, page: 1, page_size: 50 }, { silent: true }).then((res) => {
					if (this.destroyed) return
					if (res && res.code === 0 && res.data) {
						this.products = res.data.list || []
						this.productLoadedStoreId = this.storeId
					}
				}).catch(() => {}).finally(() => {
					this.productLoading = false
				})
			},
			productPrice(product) {
				const skus = (product && product.skus) || []
				const first = skus[0] || {}
				const price = Number(first.act_price || first.price || 0)
				return price > 0 ? price.toFixed(2) : '0.00'
			},
			sendProduct(product) {
				if (!product) return
				this.productPicker = false
				this.sendPayload({ type: 5, pid: product.id })
			},
			loadPendingProduct() {
				if (!this.pendingPid || this.pendingProduct || this.pendingProductLoading) return
				this.pendingProductLoading = true
				this.webapi.post('product/index', { pid: this.pendingPid }, { silent: true }).then((res) => {
					if (this.destroyed) return
					if (res && res.code === 0 && res.data) {
						const data = res.data
						const images = Array.isArray(data.images) ? data.images : []
						const sku = (data.skus && data.skus[0]) || {}
						const act = Number(sku.act_price || 0)
						const origin = Number(sku.price || data.price || 0)
						const price = act > 0 ? act : origin
						this.pendingProduct = {
							id: Number(data.id || this.pendingPid),
							name: data.name || '商品',
							thumb: images[0] || data.thumb || '',
							price,
							originalPrice: origin > price ? origin : 0
						}
					}
				}).catch(() => {}).finally(() => {
					this.pendingProductLoading = false
				})
			},
			async sendPendingProduct() {
				if (!this.pendingProduct || this.sending) return
				const ok = await this.sendPayload({ type: 5, pid: this.pendingProduct.id })
				if (ok) this.pendingProduct = null
			},
			loadPendingOrder() {
				if (!this.pendingOid || this.pendingOrder || this.pendingOrderLoading) return
				this.pendingOrderLoading = true
				this.webapi.get('order/detail', { oid: this.pendingOid }, { silent: true }).then((res) => {
					if (this.destroyed) return
					if (res && res.code === 0 && res.data) {
						const data = res.data
						const goods = Array.isArray(data.goods) ? data.goods : []
						const first = goods[0] || {}
						const baseName = first.name || data.name || '订单'
						const name = goods.length > 1 ? baseName + ' 等' + goods.length + '件' : baseName
						this.pendingOrder = {
							oid: String(data.order_number || data.oid || this.pendingOid),
							name,
							image: first.image || data.image || '',
							price: Number(data.total || 0),
							stateText: data.state_text || ''
						}
					}
				}).catch(() => {}).finally(() => {
					this.pendingOrderLoading = false
				})
			},
			async sendPendingOrder() {
				if (!this.pendingOrder || this.sending) return
				const ok = await this.sendPayload({ type: 6, oid: this.pendingOrder.oid })
				if (ok) this.pendingOrder = null
			},
			openOrders() {
				this.showTools = false
				this.showEmoji = false
				this.orderPicker = true
				this.orderLoading = true
				imOrders(this.storeId).then((data) => {
					if (this.destroyed) return
					this.orders = (data && data.list) || []
				}).catch(() => {}).finally(() => {
					this.orderLoading = false
				})
			},
			sendOrder(order) {
				if (!order || !order.oid) return
				this.orderPicker = false
				this.sendPayload({ type: 6, oid: order.oid })
			},
			openProduct(m) {
				const body = (m && m.body) || {}
				const pid = Number(body.goods_id || body.pid || 0)
				if (!pid) return
				uni.navigateTo({ url: '/pages/product/index?pid=' + pid })
			},
			productOriginalPrice(m) {
				const body = (m && m.body) || {}
				const price = Number(body.discount_price || body.price || 0)
				const original = Number(body.original_price || body.o_price || 0)
				return original > price ? original : 0
			},
			openOrder(m) {
				const oid = m && m.body && m.body.oid
				if (!oid) return
				uni.navigateTo({ url: '/pages/user/order/detail?oid=' + encodeURIComponent(oid) })
			},
			toggleVoice(m) {
				if (!m) return
				if (this.playingVoiceId === m.id) {
					this.stopVoice()
					return
				}
				const url = m.body && m.body.url
				if (!url) {
					uni.showToast({ title: '语音不可用', icon: 'none' })
					return
				}
				this.stopVoice()
				const audio = uni.createInnerAudioContext()
				this.voiceAudio = audio
				this.playingVoiceId = m.id
				audio.src = url
				audio.onEnded(() => this.stopVoice())
				audio.onError(() => {
					uni.showToast({ title: '语音播放失败', icon: 'none' })
					this.stopVoice()
				})
				audio.play()
			},
			stopVoice() {
				const audio = this.voiceAudio
				this.voiceAudio = null
				this.playingVoiceId = ''
				if (audio) {
					try { audio.stop() } catch (e) {}
					try { audio.destroy() } catch (e) {}
				}
			},
			voiceDuration(m) {
				return Math.round(Number(m && m.body && m.body.duration) || 0)
			},
			textNodes(m) {
				const text = m && m.body && m.body.text ? String(m.body.text) : ''
				return renderEmojiNodes(text, m && m.type === 8 ? 26 : 20)
			},
			bubbleClass(m) {
				const classes = [m.from === 'user' ? 'bubble-mine' : 'bubble-other']
				if (this.isMediaMessage(m)) classes.push('bubble-media')
				return classes
			},
			isMediaMessage(m) {
				return !!m && (m.type === 2 || m.type === 4 || m.type === 5 || m.type === 6)
			},
			avatarLetter(m) {
				if (m && m.from === 'user') return '我'
				const name = String(this.store.name || this.brand.name || '').trim()
				return name ? name.slice(0, 1) : '客'
			},
			statusLabel(m) {
				const raw = m && m.msg_status
				if (raw === undefined || raw === null || raw === '') return '已送达'
				switch (String(raw)) {
					case '0': return '发送中'
					case '1': return '已送达'
					case '2': return '已撤回'
					case '3': return '发送失败'
					case '5': return '待发送'
					default: return '状态未知'
				}
			},
			metaText(m) {
				if (!m) return ''
				const time = this.formatTime(m.created_at)
				if (m.from === 'user') {
					return [time, this.statusLabel(m)].filter(v => !!v).join(' · ')
				}
				const parts = []
				if (m.recalled) parts.push('已撤回')
				if (time) parts.push(time)
				return parts.join(' · ')
			},
			fallbackText(m) {
				return (m && m.body && m.body.text) || '[暂不支持的消息]'
			},
			previewImage(m) {
				const url = m && m.body && (m.body.original || m.body.thumbnail)
				if (!url) return
				uni.previewImage({ urls: [url], current: url })
			},
			formatMoney(value) {
				if (value === undefined || value === null || value === '') return '0.00'
				const number = Number(value)
				return Number.isFinite(number) ? number.toFixed(2) : String(value)
			},
			parseDate(value) {
				const raw = String(value || '').trim()
				if (!raw || raw === 'null' || raw === '0') return null
				let date
				if (/^\d+$/.test(raw)) {
					const seconds = Number(raw)
					if (seconds <= 0) return null
					date = new Date(seconds > 1000000000000 ? seconds : seconds * 1000)
				} else if (raw.indexOf('T') > -1) {
					date = new Date(raw)
					if (isNaN(date.getTime())) {
						date = new Date(raw.slice(0, 19).replace('T', ' ').replace(/-/g, '/'))
					}
				} else {
					date = new Date(raw.replace(/-/g, '/'))
				}
				return isNaN(date.getTime()) ? null : date
			},
			formatTime(value) {
				const date = this.parseDate(value)
				if (!date) return ''
				const now = new Date()
				const pad = (n) => String(n).padStart(2, '0')
				const clock = pad(date.getHours()) + ':' + pad(date.getMinutes())
				const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
				const dayDelta = Math.round((startOfDay(now) - startOfDay(date)) / 86400000)
				if (dayDelta === 0) return clock
				if (dayDelta === 1) return '昨天 ' + clock
				if (dayDelta === 2) return '前天 ' + clock
				if (dayDelta >= 3 && dayDelta <= 6) return dayDelta + '天前 ' + clock
				if (dayDelta === -1) return '明天 ' + clock
				if (dayDelta === -2) return '后天 ' + clock
				const monthDay = pad(date.getMonth() + 1) + '-' + pad(date.getDate())
				if (date.getFullYear() === now.getFullYear()) return monthDay + ' ' + clock
				return date.getFullYear() + '-' + monthDay + ' ' + clock
			}
		}
	}
</script>

<style lang="scss">
	@import '../../../common/fonts/zhiduo-icon.scss';

	page {
		background: #F7F7F7;
	}

	.service-page {
		height: 100vh;
		display: flex;
		flex-direction: column;
		background: #F6F7F9;
		box-sizing: border-box;
	}

	.top-info {
		display: flex;
		align-items: center;
		padding: 20rpx 28rpx;
		background: #fff;
		border-bottom: 1rpx solid #EAECEF;
		flex-shrink: 0;
	}

	.store-logo {
		width: 76rpx;
		height: 76rpx;
		border-radius: 16rpx;
		background: #f2f2f2;
		flex-shrink: 0;
	}

	.top-main {
		margin-left: 20rpx;
		min-width: 0;
		flex: 1;
	}

	.store-name {
		font-size: 30rpx;
		font-weight: 600;
		color: #1F2329;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.store-tip {
		margin-top: 8rpx;
		font-size: 22rpx;
		color: #8A9099;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.phone-btn {
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		background: #E3F5F2;
		color: #12A89C;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		margin-left: 20rpx;
		font-size: 36rpx;
	}

	.login-box {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
	}

	.login-tip {
		font-size: 28rpx;
		color: #666;
	}

	.login-btn {
		margin-top: 30rpx;
		padding: 18rpx 60rpx;
		border-radius: 40rpx;
		background: #12A89C;
		color: #fff;
		font-size: 28rpx;
	}

	.msg-list {
		flex: 1;
		min-height: 0;
		height: 0;
		padding: 24rpx 32rpx;
		box-sizing: border-box;
	}

	.empty-tip {
		text-align: center;
		padding: 60rpx 0;
		font-size: 24rpx;
		color: #8A9099;
	}

	.msg-row {
		display: flex;
		margin-bottom: 28rpx;
	}

	.msg-row.other {
		justify-content: flex-start;
	}

	.msg-row.mine {
		justify-content: flex-end;
	}

	.msg-block {
		max-width: 84%;
		display: flex;
		flex-direction: column;
	}

	.msg-row.other .msg-block {
		align-items: flex-start;
	}

	.msg-row.mine .msg-block {
		align-items: flex-end;
	}

	.msg-line {
		display: flex;
		align-items: flex-start;
	}

	.msg-row.mine .msg-line {
		flex-direction: row-reverse;
	}

	.avatar {
		width: 72rpx;
		height: 72rpx;
		border-radius: 12rpx;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 30rpx;
		font-weight: 500;
		color: #fff;
		overflow: hidden;
	}

	.other-avatar {
		background: #10B981;
	}

	.other-avatar.has-logo {
		background: #F2F3F5;
	}

	.mine-avatar {
		background: #EC4899;
	}

	.avatar-img {
		width: 100%;
		height: 100%;
		box-sizing: border-box;
		padding: 6rpx;
	}

	.bubble {
		position: relative;
		margin: 0 16rpx;
		padding: 20rpx 24rpx;
		border-radius: 28rpx;
		font-size: 28rpx;
		line-height: 40rpx;
		color: #1F2329;
		word-break: break-word;
		max-width: 500rpx;
		box-sizing: border-box;
		box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.04);
	}

	.bubble-other {
		background: #fff;
		border: 1rpx solid #EEEFF2;
	}

	.bubble-mine {
		background: #E0F2EB;
		color: #193B2D;
	}

	.bubble-other::before,
	.bubble-mine::after {
		content: '';
		position: absolute;
		top: 24rpx;
		width: 0;
		height: 0;
		border-top: 12rpx solid transparent;
		border-bottom: 12rpx solid transparent;
	}

	.bubble-other::before {
		left: -14rpx;
		border-right: 14rpx solid #fff;
	}

	.bubble-mine::after {
		right: -14rpx;
		border-left: 14rpx solid #E0F2EB;
	}

	.bubble-media {
		padding: 0;
		background: transparent;
		border: none;
		border-radius: 0;
		box-shadow: none;
	}

	.bubble-media::before,
	.bubble-media::after {
		display: none;
	}

	.rich-text {
		font-size: 28rpx;
		line-height: 40rpx;
		color: inherit;
	}

	.recalled-text,
	.plain-text {
		color: #8A9099;
		font-size: 24rpx;
	}

	.image-msg {
		display: block;
		max-width: 420rpx;
		max-height: 520rpx;
		border-radius: 20rpx;
		background: #eee;
	}

	.voice-msg {
		display: inline-flex;
		align-items: center;
		min-width: 160rpx;
		box-sizing: border-box;
	}

	.voice-msg.playing {
		color: #12A89C;
	}

	.voice-icon {
		font-size: 24rpx;
		margin-right: 16rpx;
	}

	.voice-duration {
		font-size: 26rpx;
	}

	.video-wrap {
		width: 420rpx;
		max-width: 100%;
		border-radius: 20rpx;
		overflow: hidden;
		background: #000;
	}

	.video-msg {
		display: block;
		width: 420rpx;
		max-width: 100%;
		height: 520rpx;
		max-height: 60vh;
	}

	.msg-card {
		display: flex;
		align-items: center;
		width: 480rpx;
		max-width: 100%;
		padding: 20rpx;
		border-radius: 28rpx;
		background: #fff;
		border: 1rpx solid #EEEFF2;
		box-sizing: border-box;
		box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.04);
	}

	.order-card {
		display: block;
	}

	.card-cover {
		width: 110rpx;
		height: 110rpx;
		border-radius: 12rpx;
		background: #f2f2f2;
		flex-shrink: 0;
	}

	.card-main {
		flex: 1;
		min-width: 0;
		margin-left: 16rpx;
	}

	.card-title {
		font-size: 26rpx;
		color: #1F2329;
		line-height: 1.4;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		overflow: hidden;
	}

	.card-price-line {
		margin-top: 8rpx;
		display: flex;
		align-items: center;
	}

	.price {
		font-size: 28rpx;
		font-weight: 600;
		color: #F2453D;
	}

	.origin-price {
		margin-left: 12rpx;
		font-size: 22rpx;
		color: #aaa;
		text-decoration: line-through;
	}

	.order-head {
		font-size: 26rpx;
		font-weight: 600;
		color: #1F2329;
	}

	.order-no {
		margin-top: 8rpx;
		font-size: 22rpx;
		color: #8A9099;
		word-break: break-all;
	}

	.order-goods {
		display: flex;
		align-items: center;
		margin-top: 14rpx;
	}

	.order-time {
		margin-top: 6rpx;
		font-size: 20rpx;
		color: #aaa;
	}

	.order-arrow {
		margin-left: 10rpx;
		font-size: 36rpx;
		color: #bbb;
		flex-shrink: 0;
	}

	.msg-meta {
		margin-top: 4rpx;
		padding: 0 16rpx 0 88rpx;
		font-size: 22rpx;
		line-height: 32rpx;
		color: #8A9099;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.msg-row.mine .msg-meta {
		padding: 0 88rpx 0 16rpx;
		text-align: right;
	}

	.composer {
		flex-shrink: 0;
		background: #F7F7F7;
		border-top: 1rpx solid #E5E5E5;
		padding-bottom: env(safe-area-inset-bottom);
	}

	.record-bar {
		display: flex;
		align-items: center;
		padding: 16rpx 24rpx;
		background: #fff6f6;
	}

	.record-dot {
		width: 16rpx;
		height: 16rpx;
		border-radius: 50%;
		background: #ff4746;
		margin-right: 12rpx;
	}

	.record-text {
		flex: 1;
		font-size: 24rpx;
		color: #333;
	}

	.record-action {
		margin-left: 18rpx;
		padding: 8rpx 24rpx;
		border-radius: 30rpx;
		font-size: 24rpx;
	}

	.record-action.cancel {
		background: #f2f2f2;
		color: #666;
	}

	.record-action.confirm {
		background: #12A89C;
		color: #fff;
	}

	.input-row {
		display: flex;
		align-items: center;
		padding: 16rpx 24rpx;
	}

	.pending-product {
		display: flex;
		align-items: center;
		margin: 12rpx 24rpx 0;
		padding: 16rpx 20rpx;
		border-radius: 20rpx;
		background: #fff;
		border: 1rpx solid #EEEFF2;
		box-sizing: border-box;
	}

	.pending-thumb {
		width: 88rpx;
		height: 88rpx;
		border-radius: 12rpx;
		background: #f2f2f2;
		flex-shrink: 0;
	}

	.pending-info {
		flex: 1;
		min-width: 0;
		margin-left: 16rpx;
	}

	.pending-name {
		font-size: 26rpx;
		color: #1F2329;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.pending-price {
		margin-top: 8rpx;
		font-size: 28rpx;
		font-weight: 600;
		color: #F2453D;
	}

	.pending-origin {
		margin-left: 10rpx;
		font-size: 22rpx;
		font-weight: 400;
		color: #aaa;
		text-decoration: line-through;
	}

	.pending-send {
		margin-left: 16rpx;
		padding: 12rpx 24rpx;
		border-radius: 30rpx;
		background: #12A89C;
		color: #fff;
		font-size: 24rpx;
		flex-shrink: 0;
	}

	.pending-send.disabled {
		background: #8FD6CF;
	}

	.pending-state {
		margin-left: 12rpx;
		font-size: 22rpx;
		font-weight: 400;
		color: #8A9099;
	}

	.pending-oid {
		margin-top: 6rpx;
		font-size: 20rpx;
		color: #aaa;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.icon-btn {
		width: 72rpx;
		height: 72rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: #4E5561;
	}

	.icon-glyph {
		font-size: 48rpx;
		color: #4E5561;
	}

	.icon-glyph.active {
		color: #12A89C;
	}

	.voice-btn {
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		border: 2rpx solid #4E5561;
		color: #4E5561;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 24rpx;
		box-sizing: border-box;
		-webkit-user-select: none;
		user-select: none;
	}

	.voice-btn.active {
		border-color: #12A89C;
		color: #12A89C;
	}

	.voice-btn.cancel {
		border-color: #F2453D;
		color: #F2453D;
	}

	.voice-hint {
		position: fixed;
		left: 50%;
		bottom: 240rpx;
		transform: translateX(-50%);
		z-index: 1500;
		min-width: 300rpx;
		padding: 28rpx 32rpx;
		border-radius: 24rpx;
		background: rgba(31, 35, 41, 0.86);
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
	}

	.voice-hint-wave {
		width: 88rpx;
		height: 88rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.16);
		color: #fff;
		font-size: 40rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.voice-hint-wave.cancel {
		background: #F2453D;
	}

	.voice-hint-text {
		margin-top: 18rpx;
		font-size: 24rpx;
		color: #fff;
	}

	.voice-hint-time {
		margin-top: 8rpx;
		font-size: 22rpx;
		color: rgba(255, 255, 255, 0.7);
	}

	.msg-input {
		flex: 1;
		min-width: 0;
		height: 72rpx;
		min-height: 72rpx;
		margin: 0 12rpx;
		padding: 0 24rpx;
		border-radius: 16rpx;
		background: #fff;
		border: 1rpx solid #E5E5E5;
		font-size: 30rpx;
		color: #1F2329;
		box-sizing: border-box;
	}

	.msg-input-placeholder {
		color: #8A9099;
		font-size: 30rpx;
	}

	.send-btn {
		padding: 0 24rpx;
		height: 64rpx;
		line-height: 64rpx;
		border-radius: 32rpx;
		background: #12A89C;
		color: #fff;
		font-size: 26rpx;
		flex-shrink: 0;
		margin-right: 8rpx;
	}

	.tool-panel {
		display: flex;
		flex-wrap: wrap;
		padding: 32rpx 32rpx 12rpx;
		border-top: 1rpx solid #E5E5E5;
		background: #F7F7F7;
	}

	.tool-item {
		width: 25%;
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-bottom: 30rpx;
	}

	.tool-icon {
		width: 112rpx;
		height: 108rpx;
		border-radius: 30rpx;
		background: #fff;
		border: 1rpx solid #EEEFF2;
		box-shadow: 0 6rpx 16rpx rgba(18, 168, 156, 0.06);
		color: #1F2329;
		font-size: 52rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
	}

	.tool-label {
		margin-top: 16rpx;
		font-size: 26rpx;
		color: #8A9099;
	}

	.emoji-panel {
		border-top: 1rpx solid #E5E5E5;
		height: 420rpx;
		background: #EDEDED;
	}

	.emoji-scroll {
		height: 420rpx;
	}

	.emoji-grid {
		display: flex;
		flex-wrap: wrap;
		padding: 12rpx 10rpx;
	}

	.emoji-item {
		width: 12.5%;
		height: 88rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.emoji-img {
		width: 56rpx;
		height: 56rpx;
	}

	.sheet-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.45);
		z-index: 2000;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
	}

	.sheet {
		background: #fff;
		border-top-left-radius: 24rpx;
		border-top-right-radius: 24rpx;
		padding-bottom: env(safe-area-inset-bottom);
		max-height: 76vh;
		display: flex;
		flex-direction: column;
	}

	.sheet-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 26rpx 30rpx 16rpx;
	}

	.sheet-title {
		font-size: 30rpx;
		font-weight: 600;
		color: #1F2329;
	}

	.sheet-close {
		font-size: 42rpx;
		color: #999;
		line-height: 1;
		padding: 0 10rpx;
	}

	.sheet-search {
		margin: 0 30rpx 16rpx;
		height: 68rpx;
		background: #f4f5f7;
		border-radius: 34rpx;
		padding: 0 24rpx;
		font-size: 26rpx;
	}

	.sheet-list {
		height: 56vh;
		padding: 0 30rpx;
		box-sizing: border-box;
	}

	.sheet-empty {
		text-align: center;
		padding: 60rpx 0;
		font-size: 26rpx;
		color: #999;
	}

	.sheet-item {
		display: flex;
		align-items: center;
		padding: 18rpx 0;
		border-bottom: 1rpx solid #f3f3f3;
	}

	.sheet-thumb {
		width: 108rpx;
		height: 108rpx;
		border-radius: 12rpx;
		background: #f2f2f2;
		flex-shrink: 0;
	}

	.order-thumb-empty {
		display: flex;
		align-items: center;
		justify-content: center;
		color: #bbb;
		font-size: 30rpx;
	}

	.sheet-info {
		flex: 1;
		min-width: 0;
		margin-left: 18rpx;
	}

	.sheet-name {
		font-size: 26rpx;
		color: #1F2329;
		line-height: 1.4;
	}

	.sheet-price {
		margin-top: 8rpx;
		font-size: 28rpx;
		color: #F2453D;
		font-weight: 600;
	}

	.sheet-meta {
		margin-top: 6rpx;
		font-size: 24rpx;
		color: #666;
	}

	.sheet-oid {
		margin-top: 4rpx;
		font-size: 20rpx;
		color: #aaa;
	}

	.order-item {
		align-items: flex-start;
	}
</style>
