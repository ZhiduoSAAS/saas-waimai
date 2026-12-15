import { cachedBrand } from './brand.js'
import webapi from './webapi.js'

// 在线客服：进入小程序内置客服会话
export function openOnlineService() {
	webapi.checkLogin(true).then((logged) => {
		if (!logged) {
			uni.showToast({ title: '请先登录', icon: 'none' })
			uni.navigateTo({ url: '/pages/user/account/login' })
			return
		}
		uni.navigateTo({ url: '/pages/user/service/index' })
	})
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
