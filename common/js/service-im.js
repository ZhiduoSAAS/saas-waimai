import webapi from './webapi.js'

const CURSOR_KEY = 'uni.service.cursor'
const POLL_INTERVAL = 4000

function readCursors() {
	const value = uni.getStorageSync(CURSOR_KEY)
	if (value && typeof value === 'object') return value
	return {}
}

export function getServiceCursor(storeId) {
	const key = String(storeId)
	const map = readCursors()
	if (!Object.prototype.hasOwnProperty.call(map, key)) return null
	const value = Number(map[key])
	return Number.isFinite(value) && value >= 0 ? value : 0
}

export function setServiceCursor(storeId, lastId) {
	const key = String(storeId)
	const map = readCursors()
	const value = Math.max(0, Number(lastId) || 0)
	if (Number(map[key]) === value) return
	map[key] = value
	uni.setStorageSync(CURSOR_KEY, map)
}

export function clearServiceCursor() {
	uni.removeStorageSync(CURSOR_KEY)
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

let timer = null
let started = false
let ticking = false

async function tick() {
	if (ticking) return
	if (!uni.getStorageSync('uni.token')) return
	if (isChatPage()) return
	const store = uni.getStorageSync('uni.store') || {}
	const storeId = Number(store.store_id) || 0
	if (!storeId) return
	ticking = true
	try {
		const cursor = getServiceCursor(storeId)
		if (cursor === null) {
			// 首次只记录当前游标，不把历史消息当作新消息弹出
			const init = await webapi.post('service/messages', { store_id: storeId, limit: 1 }, { silent: true })
			if (init && init.code === 0 && init.data) {
				setServiceCursor(storeId, Number(init.data.last_id) || 0)
			}
			return
		}
		const res = await webapi.post('service/messages', { store_id: storeId, after_id: cursor, limit: 50 }, { silent: true })
		if (!res || res.code !== 0 || !res.data) return
		const list = Array.isArray(res.data.list) ? res.data.list : []
		if (!list.length) return
		let lastId = cursor
		let latestService = null
		list.forEach((msg) => {
			const id = Number(msg && msg.id) || 0
			if (id > lastId) lastId = id
			if (msg && msg.from === 'service' && !msg.recalled) latestService = msg
		})
		if (lastId > cursor) setServiceCursor(storeId, lastId)
		if (!latestService || isChatPage()) return
		uni.$emit('service:notify', {
			storeId,
			message: latestService,
			preview: servicePreview(latestService),
			storeName: store.name || ''
		})
	} catch (e) {
	} finally {
		ticking = false
	}
}

export function startServiceNotifyPoller() {
	if (started) return
	started = true
	timer = setInterval(tick, POLL_INTERVAL)
	setTimeout(tick, 1200)
}

export function stopServiceNotifyPoller() {
	started = false
	if (timer) clearInterval(timer)
	timer = null
}
