import webapi from './webapi.js'

const MIME_TYPES = {
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	gif: 'image/gif',
	webp: 'image/webp',
	mp4: 'video/mp4',
	mp3: 'audio/mpeg',
	wav: 'audio/wav'
}

export function extOfPath(filePath, fallback = 'jpg') {
	const match = String(filePath || '').match(/\.([a-zA-Z0-9]+)(?:\?|$)/)
	const ext = match ? match[1].toLowerCase() : fallback
	return MIME_TYPES[ext] ? ext : fallback
}

const readFileBuffer = (filePath) => new Promise((resolve, reject) => {
	// #ifdef H5
	fetch(filePath).then(response => response.arrayBuffer()).then(resolve).catch(reject)
	// #endif
	// #ifdef MP-WEIXIN
	uni.getFileSystemManager().readFile({
		filePath,
		encoding: 'base64',
		success: res => resolve(uni.base64ToArrayBuffer(res.data)),
		fail: reject
	})
	// #endif
})

// 文件先向服务端申请签名地址，再直接 PUT 到 COS
export async function uploadMedia(filePath, fallbackExt = 'jpg') {
	if (!filePath) throw new Error('文件为空')
	const ext = extOfPath(filePath, fallbackExt)
	const res = await webapi.post('user/upload', { ext })
	if (!res || res.code !== 0 || !res.data || !res.data.signedUrl || !res.data.url) {
		throw new Error((res && (res.msg || res.errmsg)) || '上传失败')
	}
	const buffer = await readFileBuffer(filePath)
	await new Promise((resolve, reject) => {
		uni.request({
			url: res.data.signedUrl,
			method: 'PUT',
			data: buffer,
			header: { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' },
			success: response => {
				if (response.statusCode >= 200 && response.statusCode < 300) {
					resolve()
					return
				}
				reject(new Error('上传失败'))
			},
			fail: reject
		})
	})
	return res.data.url
}
