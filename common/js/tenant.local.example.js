// 本地租户凭据示例。
// 复制本文件为 tenant.local.js（已在 .gitignore 中，不会入库）并填写实际值：
//   copy common/js/tenant.local.example.js common/js/tenant.local.js
// 凭据来源：智朵 SaaS 后台的商户开发者设置。
// 正式与测试环境商户不同，按环境分别填写；也可只写扁平字段用于两个环境。
export default {
	prod: {
		mchId: 0,
		appKey: '',
		appSecret: ''
	},
	test: {
		mchId: 0,
		appKey: '',
		appSecret: ''
	}
}
