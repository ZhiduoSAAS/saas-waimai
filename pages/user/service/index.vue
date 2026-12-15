<template>
	<view class="service-page">
		<service-notify />
		<view class="top-info" v-if="store.name">
			<image class="store-logo" :src="brand.logo" mode="aspectFill"></image>
			<view class="top-main">
				<view class="store-name">{{ store.name }}</view>
				<view class="store-tip">在线客服 · 有问题随时咨询</view>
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
				<view v-if="m.from !== 'user'" class="avatar other-avatar"><image v-if="brand.logo" class="avatar-img" :src="brand.logo" mode="aspectFill"></image><text v-else>客</text></view>
				<view class="msg-main">
					<view class="msg-time">{{ formatTime(m.created_at) }}</view>
					<view class="bubble" :class="[m.from === 'user' ? 'bubble-mine' : 'bubble-other', isMediaMessage(m) ? 'bubble-media' : '']">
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
						<view v-else-if="m.type === 5" class="msg-card">
							<image class="card-cover" :src="m.body.img_url" mode="aspectFill"></image>
							<view class="card-main">
								<view class="card-title">{{ m.body.name || '商品' }}</view>
								<view class="card-price-line">
									<text class="price">￥{{ formatMoney(m.body.price) }}</text>
									<text v-if="m.body.o_price" class="origin-price">￥{{ formatMoney(m.body.o_price) }}</text>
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
				<view v-if="m.from === 'user'" class="avatar mine-avatar">我</view>
			</view>
		</scroll-view>

		<view v-if="logged" class="composer">
			<view v-if="recording" class="record-bar">
				<view class="record-dot"></view>
				<text class="record-text">录音中 {{ recordTimeText }}（最长 60 秒）</text>
				<view class="record-action cancel" @click="cancelRecord">取消</view>
				<view class="record-action confirm" @click="finishRecord">发送</view>
			</view>
			<view class="input-row">
				<view class="tool-btn" @click="toggleTools">{{ showTools ? '×' : '+' }}</view>
				<input class="msg-input" v-model="inputText" confirm-type="send" :disabled="sending"
					@confirm="sendText" placeholder="请输入消息..." />
				<view class="send-btn" :class="{ disabled: sending || !inputText.trim() }" @click="sendText">发送</view>
			</view>

			<view v-if="showTools" class="tool-panel">
				<view class="tool-item" @click="pickImage">
					<view class="tool-icon">图</view>
					<text>图片</text>
				</view>
				<view class="tool-item" @click="pickVideo">
					<view class="tool-icon">视</view>
					<text>视频</text>
				</view>
				<view class="tool-item" @click="startRecord">
					<view class="tool-icon">语</view>
					<text>语音</text>
				</view>
				<view class="tool-item" @click="openEmoji">
					<view class="tool-icon">笑</view>
					<text>表情</text>
				</view>
				<view class="tool-item" @click="openProducts">
					<view class="tool-icon">商</view>
					<text>商品</text>
				</view>
				<view class="tool-item" @click="openOrders">
					<view class="tool-icon">单</view>
					<text>订单</text>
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
	import { EMOJI_LIST, renderEmojiNodes } from '@/common/js/emoji.js'
	import { uploadMedia } from '@/common/js/upload.js'
	import { setServiceCursor } from '@/common/js/service-im.js'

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
				pollTimer: null,
				pollBusy: false,
				showTools: false,
				showEmoji: false,
				emojiList: EMOJI_LIST,
				recording: false,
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
				destroyed: false
			}
		},
		computed: {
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
		onLoad() {
			loadBrand().then(brand => {
				if (!this.destroyed) this.brand = brand
			})
			this.bindRecorder()
		},
		async onShow() {
			this.destroyed = false
			await this.initPage()
		},
		onHide() {
			this.stopPolling()
			this.stopVoice()
			if (this.recording) this.cancelRecord()
		},
		onUnload() {
			this.destroyed = true
			this.stopPolling()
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
			async initPage() {
				const logged = await this.webapi.checkLogin(true)
				if (this.destroyed) return
				this.logged = logged
				if (!logged) {
					this.stopPolling()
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
				if (this.inited && this.storeId === storeId) {
					this.startPolling()
					this.pollNew()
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
					const res = await this.webapi.post('service/session', { store_id: storeId }, { silent: true })
					if (this.destroyed) return
					if (!res || res.code !== 0) {
						uni.showToast({ title: (res && (res.msg || res.errmsg)) || '客服连接失败', icon: 'none' })
						return
					}
					if (res.data && res.data.store) {
						this.store = Object.assign({}, this.store, res.data.store)
						uni.setStorageSync('uni.store', this.store)
					}
					this.sessionId = (res.data && res.data.session_id) || 0
				} catch (e) {
					uni.showToast({ title: '客服连接失败', icon: 'none' })
					return
				}
				this.setTitle()
				await this.loadInitial()
				if (this.destroyed) return
				this.inited = true
				this.startPolling()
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
				value.created_at = value.created_at || ''
				value.recalled = !!value.recalled || Number(value.msg_status) === 2
				return value
			},
			async loadInitial() {
				this.loading = true
				try {
					const res = await this.webapi.post('service/messages', { store_id: this.storeId, limit: 50 }, { silent: true })
					if (this.destroyed) return
					if (res && res.code === 0 && res.data) {
						const list = (res.data.list || []).map(this.normalizeMessage)
						this.messages = list
						this.hasOlder = !!res.data.has_more
						this.oldestId = list.length ? list[0].id : 0
						this.lastId = Number(res.data.last_id) || (list.length ? list[list.length - 1].id : 0)
						setServiceCursor(this.storeId, this.lastId)
						if (list.some(m => m.from === 'service')) this.markRead()
						this.scrollToBottom()
					}
				} finally {
					this.loading = false
				}
			},
			async loadOlder() {
				if (!this.hasOlder || this.loadingOlder || this.loading || !this.oldestId) return
				this.loadingOlder = true
				try {
					const res = await this.webapi.post('service/messages', {
						store_id: this.storeId, before_id: this.oldestId, limit: 50
					}, { silent: true })
					if (this.destroyed) return
					if (res && res.code === 0 && res.data) {
						const list = (res.data.list || []).map(this.normalizeMessage)
						const known = new Set(this.messages.map(m => m.id))
						const older = list.filter(m => !known.has(m.id))
						if (older.length) {
							this.messages = older.concat(this.messages)
							this.oldestId = this.messages[0].id
						}
						this.hasOlder = !!res.data.has_more
					}
				} finally {
					this.loadingOlder = false
				}
			},
			startPolling() {
				this.stopPolling()
				this.pollTimer = setInterval(() => this.pollNew(), 2000)
			},
			stopPolling() {
				if (this.pollTimer) clearInterval(this.pollTimer)
				this.pollTimer = null
			},
			async pollNew() {
				if (this.pollBusy || !this.storeId || !this.logged || this.destroyed) return
				this.pollBusy = true
				try {
					const res = await this.webapi.post('service/messages', {
						store_id: this.storeId, after_id: this.lastId, limit: 50
					}, { silent: true })
					if (this.destroyed || !res || res.code !== 0 || !res.data) return
					const list = (res.data.list || []).map(this.normalizeMessage)
					if (!list.length) return
					const known = new Set(this.messages.map(m => m.id))
					const fresh = list.filter(m => !known.has(m.id))
					if (!fresh.length) return
					this.messages = this.messages.concat(fresh)
					this.lastId = Math.max(this.lastId, Number(res.data.last_id) || 0, fresh[fresh.length - 1].id)
					setServiceCursor(this.storeId, this.lastId)
					if (fresh.some(m => m.from === 'service' && !m.recalled)) {
						this.markRead()
						this.scrollToBottom()
					}
				} catch (e) {
				} finally {
					this.pollBusy = false
				}
			},
			markRead() {
				if (!this.storeId || !this.lastId) return
				this.webapi.post('service/read', { store_id: this.storeId, last_id: this.lastId }, { silent: true }).catch(() => {})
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
				setServiceCursor(this.storeId, this.lastId)
				this.scrollToBottom()
			},
			async sendPayload(payload) {
				if (this.sending || !this.storeId) return false
				this.sending = true
				try {
					const args = Object.assign({ store_id: this.storeId }, payload || {})
					const res = await this.webapi.post('service/send', args)
					if (!res || res.code !== 0) {
						uni.showToast({ title: (res && (res.msg || res.errmsg)) || '发送失败', icon: 'none' })
						return false
					}
					if (res.data && res.data.message) this.appendMessage(res.data.message)
					this.markRead()
					return true
				} catch (e) {
					uni.showToast({ title: '发送失败', icon: 'none' })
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
			toggleTools() {
				this.showTools = !this.showTools
				if (!this.showTools) this.showEmoji = false
			},
			openEmoji() {
				this.showEmoji = !this.showEmoji
			},
			sendEmoji(item) {
				if (!item) return
				this.showEmoji = false
				this.showTools = false
				this.sendPayload({ type: 8, text: '[' + item.name + ']' })
			},
			pickImage() {
				this.showTools = false
				this.showEmoji = false
				uni.chooseImage({
					count: 1,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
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
				})
				recorder.onStop(async (res) => {
					if (this.destroyed) return
					const cancelled = this.recordCancel
					this.recordCancel = false
					const seconds = Math.max(1, Math.round(Number(res && res.duration || 0) / 1000) || this.recordSeconds)
					this.stopRecordTimer()
					this.recording = false
					if (cancelled) return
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
					uni.showToast({ title: (err && err.errMsg) || '录音失败', icon: 'none' })
				})
			},
			startRecord() {
				this.showTools = false
				this.showEmoji = false
				if (!this.recorder) {
					uni.showToast({ title: '当前环境不支持录音', icon: 'none' })
					return
				}
				if (this.recording) return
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
					uni.showToast({ title: '录音失败', icon: 'none' })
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
			openOrders() {
				this.showTools = false
				this.showEmoji = false
				this.orderPicker = true
				this.orderLoading = true
				this.webapi.post('service/orders', { store_id: this.storeId }, { silent: true }).then((res) => {
					if (this.destroyed) return
					if (res && res.code === 0 && res.data) {
						this.orders = res.data.list || []
					}
				}).catch(() => {}).finally(() => {
					this.orderLoading = false
				})
			},
			sendOrder(order) {
				if (!order || !order.oid) return
				this.orderPicker = false
				this.sendPayload({ type: 6, oid: order.oid })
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
			isMediaMessage(m) {
				return !!m && (m.type === 2 || m.type === 4)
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
			formatTime(value) {
				const raw = String(value || '')
				if (!raw) return ''
				const date = new Date(raw.replace(/-/g, '/'))
				if (isNaN(date.getTime())) return raw
				const now = new Date()
				const pad = (n) => String(n).padStart(2, '0')
				const time = pad(date.getHours()) + ':' + pad(date.getMinutes())
				const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
				return sameDay ? time : (pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + time)
			}
		}
	}
</script>

<style lang="scss">
	page {
		background: #F7F8FA;
	}

	.service-page {
		height: 100vh;
		display: flex;
		flex-direction: column;
		background: #F7F8FA;
		box-sizing: border-box;
	}

	.top-info {
		display: flex;
		align-items: center;
		padding: 20rpx 24rpx;
		background: #fff;
		border-bottom: 1rpx solid #f0f0f0;
		flex-shrink: 0;
	}

	.store-logo {
		width: 76rpx;
		height: 76rpx;
		border-radius: 50%;
		background: #f2f2f2;
		flex-shrink: 0;
	}

	.top-main {
		margin-left: 18rpx;
		min-width: 0;
	}

	.store-name {
		font-size: 30rpx;
		font-weight: 600;
		color: #333;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.store-tip {
		margin-top: 6rpx;
		font-size: 22rpx;
		color: #999;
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
		background: #63be72;
		color: #fff;
		font-size: 28rpx;
	}

	.msg-list {
		flex: 1;
		min-height: 0;
		height: 0;
		padding: 20rpx 24rpx;
		box-sizing: border-box;
	}

	.empty-tip {
		text-align: center;
		padding: 60rpx 0;
		font-size: 24rpx;
		color: #999;
	}

	.msg-row {
		display: flex;
		align-items: flex-start;
		margin-bottom: 26rpx;
	}

	.msg-row.mine {
		flex-direction: row-reverse;
	}

	.avatar {
		width: 64rpx;
		height: 64rpx;
		border-radius: 50%;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 24rpx;
		color: #fff;
	}

	.other-avatar {
		background: #63be72;
		overflow: hidden;
	}

	.avatar-img {
		width: 100%;
		height: 100%;
	}

	.mine-avatar {
		background: #ff9f43;
	}

	.msg-main {
		max-width: 76%;
		margin: 0 16rpx;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}

	.msg-row.mine .msg-main {
		align-items: flex-end;
	}

	.msg-time {
		font-size: 20rpx;
		color: #b0b0b0;
		margin-bottom: 8rpx;
	}

	.bubble {
		padding: 18rpx 22rpx;
		border-radius: 18rpx;
		font-size: 28rpx;
		line-height: 1.5;
		color: #333;
		word-break: break-all;
		max-width: 100%;
		box-sizing: border-box;
	}

	.bubble-other {
		background: #fff;
		border-top-left-radius: 6rpx;
	}

	.bubble-mine {
		background: #d9f5de;
		border-top-right-radius: 6rpx;
	}

	.bubble-media {
		padding: 0;
		background: transparent;
		border-radius: 0;
	}

	.rich-text {
		font-size: 28rpx;
		line-height: 1.5;
	}

	.recalled-text,
	.plain-text {
		color: #999;
		font-size: 24rpx;
	}

	.image-msg {
		display: block;
		max-width: 420rpx;
		max-height: 520rpx;
		border-radius: 16rpx;
		background: #eee;
	}

	.voice-msg {
		display: inline-flex;
		align-items: center;
		min-width: 160rpx;
		padding: 16rpx 24rpx;
		border-radius: 16rpx;
		background: #fff;
		border: 1rpx solid #e6e6e6;
		box-sizing: border-box;
	}

	.bubble-mine .voice-msg {
		background: #d9f5de;
		border-color: #bfe9c6;
	}

	.voice-msg.playing {
		color: #63be72;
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
		border-radius: 16rpx;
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
		padding: 18rpx;
		border-radius: 16rpx;
		background: #fff;
		border: 1rpx solid #efefef;
		box-sizing: border-box;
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
		color: #333;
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
		color: #ff4746;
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
		color: #333;
	}

	.order-no {
		margin-top: 8rpx;
		font-size: 22rpx;
		color: #888;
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

	.composer {
		flex-shrink: 0;
		background: #fff;
		border-top: 1rpx solid #f0f0f0;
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
		background: #63be72;
		color: #fff;
	}

	.input-row {
		display: flex;
		align-items: center;
		padding: 16rpx 20rpx;
	}

	.tool-btn {
		width: 68rpx;
		height: 68rpx;
		border-radius: 50%;
		background: #f4f5f7;
		color: #666;
		font-size: 38rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.msg-input {
		flex: 1;
		height: 68rpx;
		min-height: 68rpx;
		margin: 0 14rpx;
		padding: 0 22rpx;
		border-radius: 34rpx;
		background: #f4f5f7;
		font-size: 28rpx;
		color: #333;
		box-sizing: border-box;
	}

	.send-btn {
		padding: 0 28rpx;
		height: 68rpx;
		line-height: 68rpx;
		border-radius: 34rpx;
		background: #63be72;
		color: #fff;
		font-size: 26rpx;
		flex-shrink: 0;
	}

	.send-btn.disabled {
		background: #b9e3c0;
	}

	.tool-panel {
		display: flex;
		flex-wrap: wrap;
		padding: 10rpx 20rpx 20rpx;
		border-top: 1rpx solid #f3f3f3;
	}

	.tool-item {
		width: 25%;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 16rpx 0;
		font-size: 22rpx;
		color: #666;
	}

	.tool-icon {
		width: 84rpx;
		height: 84rpx;
		border-radius: 20rpx;
		background: #f4f5f7;
		color: #555;
		font-size: 34rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 10rpx;
	}

	.emoji-panel {
		border-top: 1rpx solid #f3f3f3;
		height: 420rpx;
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
		color: #333;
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
		color: #333;
		line-height: 1.4;
	}

	.sheet-price {
		margin-top: 8rpx;
		font-size: 28rpx;
		color: #ff4746;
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
