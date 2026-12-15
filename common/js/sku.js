import webapi from './webapi.js'

const urlRe = /^(https?:)?\/\//i
const imageRe = /\.(png|jpe?g|gif|webp|bmp)(\?.*)?$/i

// 取规格中文名称；过滤掉被误放在名称字段里的图片地址
export function skuNameOf(item) {
	if (!item) return ''
	const candidates = [
		item.sku_name, item.sku_title, item.spec_name, item.norms_name,
		item.goods_spec, item.sku_text,
		item.sku && item.sku.name,
		item.spec && item.spec.name,
		item.norms && item.norms.name
	]
	for (let i = 0; i < candidates.length; i++) {
		const value = candidates[i]
		if (typeof value !== 'string') continue
		const text = value.trim()
		if (text && !urlRe.test(text) && !imageRe.test(text)) return text
	}
	return ''
}

export function skuLabel(item) {
	return skuNameOf(item) || '默认规格'
}

// 详情缓存，避免同一商品重复请求
const detailCache = {}
function productDetail(pid) {
	if (!pid) return Promise.resolve(null)
	if (!detailCache[pid]) {
		detailCache[pid] = webapi.post('product/index', { pid }).then(res => {
			return res && res.code === 0 ? res.data : null
		}).catch(() => null)
	}
	return detailCache[pid]
}

function setValue(vm, item, key, value) {
	if (vm && vm.$set) vm.$set(item, key, value)
	else item[key] = value
}

// 订单/购物车里的 sku_name 可能为空，按 sku_id 回查商品详情补全中文规格名
export function enrichSkuNames(vm, list) {
	const items = (list || []).filter(Boolean)
	return Promise.all(items.map(item => {
		const name = skuNameOf(item)
		if (name) {
			if (item.sku_name !== name) setValue(vm, item, 'sku_name', name)
			return
		}
		const pid = item.pid || item.goods_id || item.product_id || item.goods_pid
		if (!pid) return
		return productDetail(pid).then(detail => {
			const skus = (detail && detail.skus) || []
			if (!skus.length) return
			const sku = skus.find(s => String(s.sku_id) === String(item.sku_id)) ||
				(skus.length === 1 ? skus[0] : null)
			if (sku && sku.name) setValue(vm, item, 'sku_name', sku.name)
		})
	}))
}
