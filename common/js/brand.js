import webapi from './webapi.js'

const BRAND_KEY = 'uni.brand'
const FALLBACK = {
	name: '鲜花', logo: '/static/logo.jpg', service_phone: '', company: '', about: '',
	kf_url: '', kf_corp_id: '', share_days: 7, share_type: 1, share_value: 0
}
let pending = null

export function cachedBrand() {
	return uni.getStorageSync(BRAND_KEY) || FALLBACK
}

// 分享返现文案，未配置返现时返回空串
export function shareRewardText(brand) {
	const value = brand || cachedBrand()
	const days = Number(value.share_days || 0)
	const amount = Number(value.share_value || 0)
	if (!days || amount <= 0) return ''
	if (Number(value.share_type) === 2) return `好友${days}天内下单，你可获得¥${amount}返现`
	return `好友${days}天内下单，你可获得订单金额${amount}%返现`
}

export function loadBrand(force = false) {
	if (!force) {
		const cached = uni.getStorageSync(BRAND_KEY)
		if (cached && cached.logo) return Promise.resolve(cached)
	}
	if (pending) return pending
	pending = webapi.get('setting/brand').then(res => {
		pending = null
		const data = (res && res.code === 0 && res.data) || {}
		const brand = {
			name: data.name || FALLBACK.name,
			logo: data.logo || FALLBACK.logo,
			service_phone: data.service_phone || '',
			company: data.company || '',
			about: data.about || '',
			kf_url: String(data.kf_url || '').trim(),
			kf_corp_id: String(data.kf_corp_id || '').trim(),
			share_days: Number(data.share_days || 7),
			share_type: Number(data.share_type || 1),
			share_value: Number(data.share_value || 0)
		}
		uni.setStorageSync(BRAND_KEY, brand)
		return brand
	}).catch(() => {
		pending = null
		return cachedBrand()
	})
	return pending
}
