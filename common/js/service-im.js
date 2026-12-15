import tenant from './tenant.config.js'
import { encodeClientEvent, clientHeartbeatFrame, decodeServerFrame } from './socket-wire.js'

const CLIENT_EVENTS = {
	heartbeat: { id: 0x01, fields: [] },
	hello: { id: 0x0F, fields: [['events', 'string'], ['v', 'uint']] },
	open: { id: 0x11, fields: [['request_id', 'string'], ['store_id', 'uint']] },
	messages: {
		id: 0x12,
		fields: [['request_id', 'string'], ['store_id', 'uint'], ['mode', 'string'], ['cursor', 'uint'], ['limit', 'uint']]
	},
	send: { id: 0x13, fields: [['request_id', 'string'], ['store_id', 'uint'], ['payload', 'string']] },
	read: { id: 0x14, fields: [['request_id', 'string'], ['store_id', 'uint'], ['last_id', 'uint']] },
	orders: { id: 0x15, fields: [['request_id', 'string'], ['store_id', 'uint']] }
}

const SERVER_EVENTS = {
	0x80: { name: 'error', fields: ['code', 'message'] },
	0x81: { name: 'heartbeat', fields: [] },
	0x82: { name: 'system:ready', fields: ['mch_id', 'uid', 'client_type', 'branches'] },
	0xAB: { name: 'waimai:result', fields: ['request_id', 'code', 'message', 'data'] },
	0xAC: { name: 'waimai:message', fields: ['payload'] }
}

const SERVER_EVENT_IDS = [0x80, 0x81, 0x82, 0xAB, 0xAC]
const REQUEST_TIMEOUT = 15000
const HEARTBEAT_INTERVAL = 20000
const HEARTBEAT_TIMEOUT = 60000
const CURSOR_KEY = 'uni.service.cursor'

let socketTask = null
let status = 'disconnected'
let connectPromise = null
let reconnectTimer = null
let reconnectAttempts = 0
let heartbeatTimer = null
let lastHeartbeatAt = 0
let manualStop = true
let requestSeq = 0
let catchupRunning = false

const listeners = {}
const pending = {}

function readToken() {
	return uni.getStorageSync('uni.token') || ''
}

function buildSocketUrl(token) {
	let base = String(tenant.apiBase || '').trim().replace(/\/+$/, '')
	if (!base) base = 'https://saas.zhiduo.net.cn'
	base = base.replace(/^http/i, 'ws')
	return base + '/socket?token=' + encodeURIComponent(token) + '&client_type=waimai'
}

function nextRequestID() {
	requestSeq += 1
	return Date.now().toString(36) + '-' + requestSeq.toString(36)
}

function onImEvent(name, handler) {
	if (!name || typeof handler !== 'function') return
	if (!listeners[name]) listeners[name] = new Set()
	listeners[name].add(handler)
}

function offImEvent(name, handler) {
	const set = listeners[name]
	if (!set) return
	if (handler) set.delete(handler)
	else listeners[name] = new Set()
}

function emitLocal(name, payload) {
	const set = listeners[name]
	if (!set) return
	set.forEach((handler) => {
		try {
			handler(payload)
		} catch (e) {}
	})
}

export function servicePreview(message) {
	if (!message) return ''
	if (message.recalled) return '消息已撤回'
	const body = message.body || {}
	switch (Number(message.type)) {
	case 1:
		return String(body.text || '[消息]')
	case 8:
		return String(body.text || '[表情]')
	case 2:
		return '[图片]'
	case 3:
		return '[语音]'
	case 4:
		return '[视频]'
	case 5:
		return '[商品] ' + String(body.name || '')
	case 6:
		return '[订单] ' + String(body.oid || '')
	default:
		return String(body.text || '[新消息]')
	}
}

function isChatPage() {
	try {
		const pages = getCurrentPages()
		const last = pages && pages[pages.length - 1]
		return !!last && last.route === 'pages/user/service/index'
	} catch (e) {
		return false
	}
}

function clearReconnectTimer() {
	if (reconnectTimer) clearTimeout(reconnectTimer)
	reconnectTimer = null
}

function stopHeartbeat() {
	if (heartbeatTimer) clearInterval(heartbeatTimer)
	heartbeatTimer = null
}

function startHeartbeat(task) {
	stopHeartbeat()
	lastHeartbeatAt = Date.now()
	heartbeatTimer = setInterval(() => {
		if (socketTask !== task || status !== 'open') return
		if (Date.now() - lastHeartbeatAt > HEARTBEAT_TIMEOUT) {
			handleDisconnect(task)
			scheduleReconnect()
			return
		}
		try {
			task.send({ data: clientHeartbeatFrame() })
		} catch (e) {}
	}, HEARTBEAT_INTERVAL)
}

function rejectAllPending(message) {
	Object.keys(pending).forEach((key) => {
		const item = pending[key]
		if (!item) return
		clearTimeout(item.timer)
		delete pending[key]
		const err = new Error(message || '连接已断开')
		item.reject(err)
	})
}

function cleanupSocket(task) {
	if (task && socketTask && socketTask !== task) return
	status = 'disconnected'
	socketTask = null
	connectPromise = null
	stopHeartbeat()
	rejectAllPending('连接已断开')
	emitLocal('socket:closed', {})
}

function scheduleReconnect() {
	if (manualStop || reconnectTimer) return
	if (!readToken()) return
	if (reconnectAttempts >= 5) return
	const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 10000)
	reconnectAttempts += 1
	reconnectTimer = setTimeout(() => {
		reconnectTimer = null
		if (manualStop || !readToken()) return
		connectImSocket().catch(() => {})
	}, delay)
}

function parseData(text) {
	if (!text) return null
	try {
		return JSON.parse(String(text))
	} catch (e) {
		return null
	}
}

function handleResult(fields) {
	const requestID = fields.request_id
	const item = pending[requestID]
	if (!item) return
	clearTimeout(item.timer)
	delete pending[requestID]
	const code = Number(fields.code) || 0
	const data = parseData(fields.data)
	if (code === 0) {
		item.resolve(data || {})
		return
	}
	const err = new Error(String(fields.message || '操作失败'))
	err.code = code
	item.reject(err)
}

function readCursor() {
	return Number(uni.getStorageSync(CURSOR_KEY)) || 0
}

function writeCursor(id) {
	const value = Number(id) || 0
	if (value > readCursor()) uni.setStorageSync(CURSOR_KEY, value)
}

function noteMessageList(data) {
	const list = (data && data.list) || []
	let maxID = 0
	list.forEach((item) => {
		const id = Number(item && item.id) || 0
		if (id > maxID) maxID = id
	})
	if (maxID) writeCursor(maxID)
}

function emitServiceNotify(payload, message, storeName) {
	if (!message || message.from !== 'service' || message.recalled || Number(message.msg_status) === 2) return
	if (isChatPage()) return
	uni.$emit('service:notify', {
		storeId: Number(payload && (payload.store_id || payload.poi_id)) || 0,
		message,
		preview: servicePreview(message),
		storeName: storeName || (payload && (payload.poi_name || payload.store_name)) || ''
	})
}

function handleWaimaiMessage(text) {
	const payload = parseData(text)
	if (!payload) return
	const message = payload.message || null
	if (message && message.id) writeCursor(message.id)
	emitServiceNotify(payload, message)
	emitLocal('waimai:message', payload)
}

function catchupServiceMessages() {
	if (catchupRunning || !readToken() || isChatPage()) return
	const store = uni.getStorageSync('uni.store') || {}
	const storeId = Number(store.store_id) || 0
	const cursor = readCursor()
	if (!storeId || !cursor) return
	catchupRunning = true
	imOpen(storeId).then((opened) => {
		return imMessages(storeId, { mode: 'after', cursor, limit: 30 }).then((data) => {
			const list = (data && data.list) || []
			let latest = null
			list.forEach((item) => {
				if (item && item.from === 'service' && !item.recalled && Number(item.msg_status) !== 2) latest = item
			})
			const storeName = (opened && opened.store && opened.store.name) || store.name || ''
			emitServiceNotify({ store_id: storeId }, latest, storeName)
		})
	}).catch(() => {}).finally(() => {
		catchupRunning = false
	})
}

function handleFrame(buffer) {
	let frame
	try {
		frame = decodeServerFrame(buffer)
	} catch (e) {
		return
	}
	const spec = SERVER_EVENTS[frame.eventId]
	if (!spec) return
	const fields = {}
	spec.fields.forEach((name, index) => {
		fields[name] = frame.fields[index]
	})
	if (frame.eventId === 0x81) {
		lastHeartbeatAt = Date.now()
		return
	}
	if (frame.eventId === 0x80) {
		emitLocal('error', fields)
		return
	}
	if (frame.eventId === 0x82) {
		emitLocal('system:ready', fields)
		return
	}
	if (frame.eventId === 0xAB) {
		handleResult(fields)
		return
	}
	if (frame.eventId === 0xAC) {
		handleWaimaiMessage(fields.payload)
	}
}

function handleSocketMessage(data) {
	if (!data) return
	if (typeof data === 'string') return
	if (data instanceof ArrayBuffer) {
		handleFrame(data)
		return
	}
	if (ArrayBuffer.isView(data)) {
		handleFrame(data.buffer.slice(data.byteOffset || 0, (data.byteOffset || 0) + data.byteLength))
		return
	}
	if (typeof Blob !== 'undefined' && data instanceof Blob) {
		data.arrayBuffer().then(handleFrame).catch(() => {})
	}
}

export function connectImSocket() {
	if (socketTask && status === 'open') return Promise.resolve()
	if (connectPromise) return connectPromise
	const token = readToken()
	if (!token) return Promise.reject(new Error('请先登录'))
	if (typeof uni.connectSocket !== 'function') return Promise.reject(new Error('当前环境不支持实时连接'))
	manualStop = false
	clearReconnectTimer()
	status = 'connecting'
	connectPromise = new Promise((resolve, reject) => {
		let settled = false
		let connectTimer = null
		const finishReject = (err) => {
			if (settled) return
			settled = true
			if (connectTimer) clearTimeout(connectTimer)
			connectPromise = null
			if (status === 'connecting') status = 'disconnected'
			reject(err)
		}
		let task
		try {
			task = uni.connectSocket({
				url: buildSocketUrl(token),
				complete: () => {}
			})
		} catch (e) {
			finishReject(e)
			return
		}
		socketTask = task
		connectTimer = setTimeout(() => {
			if (settled) return
			finishReject(new Error('连接超时'))
			cleanupSocket(task)
			try { task.close && task.close({}) } catch (e) {}
			scheduleReconnect()
		}, 12000)
		task.onOpen(() => {
			if (socketTask !== task) return
			if (connectTimer) clearTimeout(connectTimer)
			status = 'open'
			reconnectAttempts = 0
			clearReconnectTimer()
			try {
				task.send({
					data: encodeClientEvent(CLIENT_EVENTS.hello.id, CLIENT_EVENTS.hello.fields, {
						events: SERVER_EVENT_IDS.join(','),
						v: 0
					})
				})
			} catch (e) {}
			startHeartbeat(task)
			if (!settled) {
				settled = true
				connectPromise = null
				resolve()
			}
			emitLocal('socket:ready', {})
			catchupServiceMessages()
		})
		task.onMessage((res) => {
			if (socketTask !== task) return
			handleSocketMessage(res && res.data !== undefined ? res.data : res)
		})
		task.onClose((res) => {
			if (socketTask !== task) return
			cleanupSocket(task)
			if (!settled) finishReject(new Error('连接已断开'))
			scheduleReconnect()
		})
		task.onError(() => {
			if (socketTask !== task) return
			cleanupSocket(task)
			if (!settled) finishReject(new Error('连接失败'))
			scheduleReconnect()
		})
	})
	return connectPromise
}

export function startImSocket() {
	return connectImSocket().catch(() => {})
}

export function stopImSocket() {
	manualStop = true
	clearReconnectTimer()
	stopHeartbeat()
	rejectAllPending('连接已关闭')
	const task = socketTask
	socketTask = null
	status = 'disconnected'
	connectPromise = null
	if (task) {
		try { task.close && task.close({}) } catch (e) {}
	}
}

function request(eventName, payload, timeout) {
	const spec = CLIENT_EVENTS[eventName]
	if (!spec) return Promise.reject(new Error('不支持的事件'))
	return connectImSocket().then(() => new Promise((resolve, reject) => {
		const requestID = nextRequestID()
		const timer = setTimeout(() => {
			if (!pending[requestID]) return
			delete pending[requestID]
			reject(new Error('请求超时，请重试'))
		}, timeout || REQUEST_TIMEOUT)
		pending[requestID] = { resolve, reject, timer }
		const data = Object.assign({ request_id: requestID }, payload || {})
		let frame
		try {
			frame = encodeClientEvent(spec.id, spec.fields, data)
		} catch (e) {
			clearTimeout(timer)
			delete pending[requestID]
			reject(e)
			return
		}
		const task = socketTask
		if (!task || status !== 'open') {
			clearTimeout(timer)
			delete pending[requestID]
			reject(new Error('连接已断开'))
			return
		}
		try {
			task.send({
				data: frame,
				fail: () => {
					const item = pending[requestID]
					if (!item) return
					clearTimeout(item.timer)
					delete pending[requestID]
					item.reject(new Error('发送失败'))
				}
			})
		} catch (e) {
			clearTimeout(timer)
			delete pending[requestID]
			reject(new Error('发送失败'))
		}
	}))
}

export function imOpen(storeId) {
	return request('open', { store_id: Number(storeId) || 0 })
}

export function imMessages(storeId, options) {
	const value = options || {}
	return request('messages', {
		store_id: Number(storeId) || 0,
		mode: String(value.mode || 'latest'),
		cursor: Number(value.cursor) || 0,
		limit: Number(value.limit) || 30
	}).then((data) => {
		noteMessageList(data)
		return data
	})
}

export function imSend(storeId, payload) {
	return request('send', {
		store_id: Number(storeId) || 0,
		payload: JSON.stringify(payload || {})
	})
}

export function imRead(storeId, lastId) {
	return request('read', {
		store_id: Number(storeId) || 0,
		last_id: Number(lastId) || 0
	})
}

export function imOrders(storeId) {
	return request('orders', { store_id: Number(storeId) || 0 })
}

export { onImEvent, offImEvent }
