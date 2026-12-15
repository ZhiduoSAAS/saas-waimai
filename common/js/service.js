import { cachedBrand } from './brand.js'

// 在线客服
export function openOnlineService() {
	const brand = cachedBrand()
	if (!brand.kf_url || !brand.kf_corp_id) {
		uni.showToast({ title: '客服尚未配置', icon: 'none' })
		return
	}
	// #ifdef H5
	window.location.href = brand.kf_url
	// #endif
	// #ifdef MP-WEIXIN
	wx.openCustomerServiceChat({
		extInfo: { url: brand.kf_url },
		corpId: brand.kf_corp_id,
		success(res) {
			console.log('openCustomerServiceChat success', res)
		},
		fail(res) {
			uni.showToast({ title: res.errMsg, icon: 'none' })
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
