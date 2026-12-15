// Go socket 二进制帧编解码：仅覆盖小程序客服使用的基础字段类型
const HEADER_SIZE = 11
const PROTOCOL_VERSION = 2
const MAX_FRAME_SIZE = 0xFFFF

function utf8Encode(text) {
	const str = String(text == null ? '' : text)
	const bytes = []
	for (let i = 0; i < str.length; i++) {
		let code = str.charCodeAt(i)
		if (code >= 0xD800 && code <= 0xDBFF && i + 1 < str.length) {
			const next = str.charCodeAt(i + 1)
			if (next >= 0xDC00 && next <= 0xDFFF) {
				code = 0x10000 + ((code - 0xD800) << 10) + (next - 0xDC00)
				i++
			}
		}
		if (code < 0x80) {
			bytes.push(code)
		} else if (code < 0x800) {
			bytes.push(0xC0 | (code >> 6), 0x80 | (code & 0x3F))
		} else if (code < 0x10000) {
			bytes.push(0xE0 | (code >> 12), 0x80 | ((code >> 6) & 0x3F), 0x80 | (code & 0x3F))
		} else {
			bytes.push(
				0xF0 | (code >> 18),
				0x80 | ((code >> 12) & 0x3F),
				0x80 | ((code >> 6) & 0x3F),
				0x80 | (code & 0x3F)
			)
		}
	}
	return bytes
}

function utf8Decode(bytes, start, length) {
	let result = ''
	let i = start
	const end = start + length
	while (i < end) {
		const first = bytes[i++]
		let code = 0
		if (first < 0x80) {
			code = first
		} else if ((first & 0xE0) === 0xC0) {
			code = ((first & 0x1F) << 6) | (bytes[i++] & 0x3F)
		} else if ((first & 0xF0) === 0xE0) {
			code = ((first & 0x0F) << 12) | ((bytes[i++] & 0x3F) << 6) | (bytes[i++] & 0x3F)
		} else {
			code = ((first & 0x07) << 18) | ((bytes[i++] & 0x3F) << 12) | ((bytes[i++] & 0x3F) << 6) | (bytes[i++] & 0x3F)
		}
		if (code > 0xFFFF) {
			code -= 0x10000
			result += String.fromCharCode(0xD800 + (code >> 10), 0xDC00 + (code & 0x3FF))
		} else {
			result += String.fromCharCode(code)
		}
	}
	return result
}

function pushUint32(list, value) {
	const v = Number(value) >>> 0
	list.push((v >>> 24) & 0xFF, (v >>> 16) & 0xFF, (v >>> 8) & 0xFF, v & 0xFF)
}

function uint64Parts(value) {
	if (typeof value === 'bigint') {
		return [Number((value >> 32n) & 0xFFFFFFFFn), Number(value & 0xFFFFFFFFn)]
	}
	if (typeof value === 'string' && !/^\d+$/.test(value)) {
		throw new Error('invalid uint field')
	}
	let text = String(value == null ? 0 : value)
	if (!/^\d+$/.test(text)) throw new Error('invalid uint field')
	if (typeof BigInt !== 'undefined') {
		const big = BigInt(text)
		if (big < 0n || big > (1n << 64n) - 1n) throw new Error('uint overflow')
		return [Number((big >> 32n) & 0xFFFFFFFFn), Number(big & 0xFFFFFFFFn)]
	}
	const num = Number(text)
	if (!Number.isFinite(num) || num < 0 || num > 4294967295) throw new Error('uint overflow')
	return [0, num >>> 0]
}

function pushUint64(list, value) {
	const parts = uint64Parts(value)
	pushUint32(list, parts[0])
	pushUint32(list, parts[1])
}

function encodeField(list, type, value) {
	if (type === 'string') {
		const bytes = utf8Encode(value == null ? '' : value)
		list.push(6)
		pushUint32(list, bytes.length)
		for (let i = 0; i < bytes.length; i++) list.push(bytes[i])
	} else if (type === 'uint') {
		list.push(3)
		pushUint64(list, value == null ? 0 : value)
	} else if (type === 'bool') {
		list.push(value ? 2 : 1)
	} else {
		throw new Error('unsupported socket field type: ' + type)
	}
}

export function encodeClientEvent(eventId, specs, payload) {
	const body = []
	const data = payload || {}
	for (let i = 0; i < specs.length; i++) {
		const name = specs[i][0]
		const type = specs[i][1]
		encodeField(body, type, data[name])
	}
	const total = HEADER_SIZE + body.length
	if (total > MAX_FRAME_SIZE) throw new Error('socket frame too large')
	const buffer = new ArrayBuffer(total)
	const bytes = new Uint8Array(buffer)
	const view = new DataView(buffer)
	view.setUint16(0, total)
	bytes[2] = PROTOCOL_VERSION
	view.setUint32(3, Math.floor(Date.now() / 1000) >>> 0)
	view.setUint16(7, eventId)
	view.setUint16(9, body.length)
	for (let i = 0; i < body.length; i++) bytes[HEADER_SIZE + i] = body[i]
	return buffer
}

export function clientHeartbeatFrame() {
	return new Uint8Array([0, 5, PROTOCOL_VERSION, 0x00, 0x01]).buffer
}

function readUint64(view, offset) {
	const hi = view.getUint32(offset)
	const lo = view.getUint32(offset + 4)
	if (hi === 0) return lo
	if (hi < 0x200000) return hi * 4294967296 + lo
	return '0x' + hi.toString(16) + ('00000000' + lo.toString(16)).slice(-8)
}

function readValue(bytes, view, state) {
	const tag = bytes[state.offset++]
	switch (tag) {
		case 0:
			return null
		case 1:
			return false
		case 2:
			return true
		case 3: {
			const value = readUint64(view, state.offset)
			state.offset += 8
			return value
		}
		case 4: {
			const start = state.offset
			const hi = view.getUint32(start)
			const lo = view.getUint32(start + 4)
			state.offset += 8
			if (hi < 0x80000000) return hi * 4294967296 + lo
			if (typeof view.getBigInt64 === 'function') return Number(view.getBigInt64(start))
			return 0
		}
		case 5: {
			const value = view.getFloat64(state.offset)
			state.offset += 8
			return value
		}
		case 6: {
			const length = view.getUint32(state.offset)
			state.offset += 4
			const value = utf8Decode(bytes, state.offset, length)
			state.offset += length
			return value
		}
		case 7: {
			const count = view.getUint32(state.offset)
			state.offset += 4
			const list = []
			for (let i = 0; i < count; i++) list.push(readValue(bytes, view, state))
			return list
		}
		case 8: {
			state.offset += 4
			const size = view.getUint16(state.offset)
			state.offset += 2
			const bitmapStart = state.offset
			state.offset += size
			const values = []
			for (let id = 0; id < size * 8; id++) {
				if (bytes[bitmapStart + (id >> 3)] & (1 << (id % 8))) {
					values.push(readValue(bytes, view, state))
				}
			}
			return values
		}
		default:
			throw new Error('unknown socket value tag')
	}
}

export function decodeServerFrame(buffer) {
	const bytes = new Uint8Array(buffer)
	if (bytes.length === 5) {
		const view = new DataView(buffer)
		if (bytes[2] !== PROTOCOL_VERSION) throw new Error('unsupported protocol version')
		return { eventId: view.getUint16(3), fields: [] }
	}
	if (bytes.length < HEADER_SIZE || bytes.length > MAX_FRAME_SIZE) throw new Error('invalid frame size')
	const view = new DataView(buffer)
	if (bytes[2] !== PROTOCOL_VERSION) throw new Error('unsupported protocol version')
	if (view.getUint16(0) !== bytes.length) throw new Error('invalid frame length')
	if (view.getUint16(9) !== bytes.length - HEADER_SIZE) throw new Error('invalid payload length')
	const eventId = view.getUint16(7)
	const state = { offset: HEADER_SIZE }
	const end = bytes.length
	const fields = []
	while (state.offset < end) {
		fields.push(readValue(bytes, view, state))
	}
	return { eventId, fields }
}
