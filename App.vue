<script>
	import { loadBrand } from './common/js/brand.js'
	import webapi from './common/js/webapi.js'
	import { startServiceNotifyPoller, stopServiceNotifyPoller } from './common/js/service-im.js'

	export default {
		onLaunch: function(options) {
			this.captureInvite(options)
			loadBrand(true)
			// 启动时自动定位并默认选择第一个门店（已选过门店则沿用）
			webapi.ensureStore()
			startServiceNotifyPoller()
		},
		onShow: function(options) {
			this.captureInvite(options)
			startServiceNotifyPoller()
		},
		onHide: function() {
			stopServiceNotifyPoller()
		},
		methods: {
			// 通过邀请分享进入时记录邀请人，登录时回传给后端绑定关系
			captureInvite(options) {
				const query = (options && options.query) || {}
				const invite = query.invite || uni.getStorageSync('uni.pendingInvite')
				if (invite) {
					uni.setStorageSync('uni.pendingInvite', String(invite))
				}
			}
		}
	}
</script>

<style lang="scss">
	/*每个页面公共css */
	@import "uview-ui/index.scss";
</style>
