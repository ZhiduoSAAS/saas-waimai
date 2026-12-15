import { cachedBrand } from './brand.js'

// 在线客服
export function openOnlineService() {
	const brand = cachedBrand()
	const url = String(brand.kf_url || '').trim()
	const corpId = String(brand.kf_corp_id || '').trim()
	if (!url || !corpId) {
		uni.showToast({ title: '客服尚未配置', icon: 'none' })
		return
	}
	// #ifdef H5
	window.location.href = url
	// #endif
	// #ifdef MP-WEIXIN
	wx.openCustomerServiceChat({
		extInfo: { url },
		corpId,
		success(res) {
			console.log('openCustomerServiceChat success', res)
		},
		fail(res) {
			const msg = (res && res.errMsg) || ''
			console.error('openCustomerServiceChat fail', res, { url, corpId })
			// corpId 未绑定到当前小程序，或基础库/环境不支持时给出可读提示
			const title = msg.indexOf('corpId') > -1 || msg.indexOf('not supported') > -1
				? '在线客服暂不可用，请拨打客服电话'
				: '打开客服失败'
			uni.showToast({ title, icon: 'none' })
		}
	})
	// #endif
}

// 电话客服
export function callService() {
	const phone = cachedBrand().service_phone
	if (!phone) {
		uni.showToast({ title: '客服电话尚未配置', icon: 'none' })
		return
	}
	uni.makePhoneCall({
		phoneNumber: phone,
		fail(err) {
			// 用户取消拨号是正常操作，不当作错误上报
			const msg = (err && err.errMsg) || ''
			if (msg.indexOf('cancel') === -1) {
				uni.showToast({ title: '拨号失败', icon: 'none' })
			}
		}
	})
}

// 底部弹出客服选择
export function showServiceSheet() {
	uni.showActionSheet({
		itemList: ['在线客服', '电话客服'],
		success(res) {
			if (res.tapIndex === 0) {
				openOnlineService()
			} else if (res.tapIndex === 1) {
				callService()
			}
		}
	})
}
