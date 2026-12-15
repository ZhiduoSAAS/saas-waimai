import { sha256 } from 'js-sha256'
import tenant from './tenant.config.js'

const tokenKey = 'uni.token'

const randomString = (length) => {
	const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
	let value = ''
	for (let index = 0; index < length; index++) {
		value += chars[Math.floor(Math.random() * chars.length)]
	}
	return value
}

const sortedQuery = (params) => {
	const keys = Object.keys(params || {}).sort()
	return keys.map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`).join('&')
}

const bodyHash = (body) => sha256(body || '')

const signHeaders = (method, path, query, body) => {
	const timestamp = String(Math.floor(Date.now() / 1000))
	const nonce = randomString(32)
	const canonical = [
		method.toUpperCase(),
		path,
		query,
		String(tenant.mchId),
		tenant.appKey,
		timestamp,
		nonce,
		bodyHash(body)
	].join('\n')
	return {
		'X-Waimai-Mch-Id': String(tenant.mchId),
		'X-Waimai-AppKey': tenant.appKey,
		'X-Waimai-Timestamp': timestamp,
		'X-Waimai-Nonce': nonce,
		'X-Waimai-Sign': sha256.hmac(tenant.appSecret, canonical)
	}
}

const normalize = (action, result) => {
	if (!result || typeof result !== 'object') result = { code: 10002, msg: '系统繁忙', data: {} }
	if (!result.errmsg) result.errmsg = result.msg
	if (!result.message) result.message = result.msg
	const data = result.data || {}
	if (action === 'product/type') {
		result.list = data.list || []
	}
	if (action === 'product/list') {
		result.list = { data: data.list || [], last_page: data.last_page || 1 }
	}
	if (action === 'order/cart' && data.list) {
		result.list = data.list
	}
	if (action === 'user/address' && data.list) {
		result.list = data.list
	}
	if (action === 'order/precreate') {
		result.list = data.list || []
		result.amount = data.amount
	}
	if (action === 'order/create') {
		result.data = data
		result.data.payend = data.pay_expire_at
	}
	return result
}

// 商品、购物车与下单都按当前门店取数，未显式传 store_id 时用本地选择的门店
const storeScopedActions = [
	'product/type', 'product/list', 'product/index', 'product/norms',
	'order/cart', 'order/precreate', 'order/create', 'store/delivery-rule',
	'service/session', 'service/messages', 'service/send', 'service/read', 'service/orders'
]

const storeKey = 'uni.store'
let storePromise = null

// 获取用户当前位置（gcj02），拒绝授权或失败时返回 null
export const getUserLocation = () => new Promise((resolve) => {
	uni.getLocation({
		type: 'gcj02',
		success: (res) => resolve({ lat: res.latitude, lng: res.longitude }),
		fail: () => resolve(null)
	})
})

// 自动获取第一个门店：优先使用本地已选门店；没有时按用户定位拉取门店列表并默认选第一个
export const ensureStore = (force = false) => {
	if (!force) {
		const cached = uni.getStorageSync(storeKey)
		if (cached && cached.store_id) return Promise.resolve(cached)
	}
	if (storePromise) return storePromise
	storePromise = getUserLocation().then((loc) => {
		const params = {}
		if (loc) {
			params.lat = loc.lat
			params.lng = loc.lng
		}
		return request('store/list', 'GET', params)
	}).then((res) => {
		const data = (res && res.data) || {}
		const list = data.list || (res && res.list) || []
		const store = list[0] || null
		if (store) {
			uni.setStorageSync(storeKey, store)
		}
		storePromise = null
		return store
	}).catch(() => {
		storePromise = null
		return null
	})
	return storePromise
}

const normalizeParams = (action, params) => {
	const value = { ...(params || {}) }
	if (action === 'product/list' && value.categoryid !== undefined && value.category_id === undefined) {
		value.category_id = value.categoryid
	}
	if (action === 'invoice/check' && value.id !== undefined && value.oid === undefined) {
		value.oid = value.id
	}
	if (storeScopedActions.indexOf(action) >= 0 && value.store_id === undefined) {
		const store = uni.getStorageSync('uni.store')
		if (store && store.store_id) value.store_id = store.store_id
	}
	return value
}

// 商户未开通/停用：统一跳到提示页，避免每个接口重复跳转
let merchantDisabledLock = false
const toMerchantDisabled = (msg) => {
	if (merchantDisabledLock) return
	merchantDisabledLock = true
	setTimeout(() => {
		merchantDisabledLock = false
	}, 2000)
	uni.reLaunch({
		url: '/pages/error/index?msg=' + encodeURIComponent(msg || '商户未开通或已停用')
	})
}

const request = async (action, method, params, options) => {
	// 门店维度的接口在未选门店时先自动定位并选择第一个门店
	if (storeScopedActions.indexOf(action) >= 0 && (!params || params.store_id === undefined)) {
		const stored = uni.getStorageSync(storeKey)
		if (!stored || !stored.store_id) {
			await ensureStore()
		}
	}
	return new Promise((resolve) => {
		params = normalizeParams(action, params)
		const path = `/api/app/waimai/${action}`
		const query = method === 'GET' ? sortedQuery(params) : ''
		const body = method === 'POST' ? JSON.stringify(params || {}) : ''
		const url = `${tenant.apiBase}${path}${query ? '?' + query : ''}`
		const headers = signHeaders(method, path, query, body)
		headers['Content-Type'] = 'application/json'
		const token = uni.getStorageSync(tokenKey)
		if (token) {
			headers.Authorization = `Bearer ${token}`
		}
		uni.request({
			url,
			method,
			data: body || undefined,
			header: headers,
			dataType: 'json',
			success: (response) => {
				const result = response.data || {}
				if (result.code === 6001) {
					toMerchantDisabled(result.msg)
				} else if (result.code === 4001) {
					uni.removeStorageSync(tokenKey)
					uni.removeStorageSync('uni.service.cursor')
					uni.setStorageSync('uni.login', false)
					// 静默模式下只清理登录态，不强制跳转登录页
					if (!options || !options.silent) {
						uni.navigateTo({ url: '/pages/user/account/login' })
					}
				}
				resolve(normalize(action, result))
			},
			fail: () => {
				if (!options || !options.silent) {
					uni.showToast({ title: '当前网络不可用，请检查网络', icon: 'none' })
				}
				resolve(normalize(action, { code: 10002, msg: '系统繁忙', data: {} }))
			}
		})
	})
}

const get = (action, params, options) => request(action, 'GET', params, options)
const post = (action, data, options) => request(action, 'POST', data, options)

async function checkLogin(silent = false) {
	if (!uni.getStorageSync(tokenKey)) {
		return false
	}
	if (uni.getStorageSync('uni.login', false)) {
		return true
	}
	const result = await post('account/check', {}, silent ? { silent: true } : undefined)
	if (result.code === 0 && result.data && result.data.state) {
		uni.setStorageSync('uni.login', true)
		return true
	}
	return false
}

export default {
	get,
	post,
	checkLogin,
	ensureStore,
	getUserLocation
}
