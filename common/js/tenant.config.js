// 接口环境配置
// 正式环境：https://saas.zhiduo.net.cn
// 测试环境：https://dev-saas.zhiduo.net.cn
const ENV_STORAGE_KEY = 'uni.apiEnv'

export const API_ENVIRONMENTS = {
	prod: { label: '正式环境', apiBase: 'https://saas.zhiduo.net.cn' },
	test: { label: '测试环境', apiBase: 'https://dev-saas.zhiduo.net.cn' }
}

// 是否为发行（打包上传）构建：发行构建固定使用正式环境，避免把测试地址带上线
export function isReleaseBuild() {
	return process.env.NODE_ENV === 'production'
}

// 当前生效的环境标识：发行构建强制 prod；开发运行时读取本地缓存，默认 prod
export function getApiEnv() {
	if (isReleaseBuild()) {
		return 'prod'
	}
	return uni.getStorageSync(ENV_STORAGE_KEY) === 'test' ? 'test' : 'prod'
}

// 本地租户凭据（tenant.local.js 已 gitignore，不提交）
// 支持按环境分别配置 { prod: {...}, test: {...} }，也兼容旧的扁平写法（同时用于两个环境）
// 不存在时自动跳过，需复制 tenant.local.example.js 后填写
let localTenant = {}
const localTenantCtx = require.context('./', false, /^\.\/tenant\.local\.js$/)
if (localTenantCtx.keys().length) {
	const mod = localTenantCtx('./tenant.local.js')
	localTenant = mod.default || mod
}

const resolveCredentials = (env) => {
	const scoped = localTenant && localTenant[env]
	const source = scoped && typeof scoped === 'object' ? scoped : localTenant
	return {
		mchId: Number(source.mchId || 0),
		appKey: source.appKey || '',
		appSecret: source.appSecret || ''
	}
}

const tenant = {
	apiBase: '',
	mchId: 0,
	appKey: '',
	appSecret: ''
}

const applyEnv = (env) => {
	const creds = resolveCredentials(env)
	tenant.apiBase = API_ENVIRONMENTS[env].apiBase
	tenant.mchId = creds.mchId
	tenant.appKey = creds.appKey
	tenant.appSecret = creds.appSecret
}

applyEnv(getApiEnv())

// 切换环境（仅开发运行时可用，发行构建下固定正式环境；切换后需调用 clearEnvStorage 清理环境相关缓存）
export function setApiEnv(env) {
	if (isReleaseBuild() || !API_ENVIRONMENTS[env]) {
		return getApiEnv()
	}
	uni.setStorageSync(ENV_STORAGE_KEY, env)
	applyEnv(env)
	return env
}

// 不同环境的登录态、品牌、门店等缓存不通用，切换环境时一并清空
export function clearEnvStorage() {
	[
		'uni.token', 'uni.login', 'uni.brand', 'uni.store',
		'uni.inviteCode', 'uni.categoryid', 'order_detail_cache', 'uni.pendingInvite', 'uni.service.cursor'
	].forEach((key) => {
		uni.removeStorageSync(key)
	})
}

export default tenant
