// 美团表情库：与后台 IM（views/im/emoji-list.ts）同名，图片随小程序本地打包
const EMOJI_LOCAL_BASE = '/static/images/emojis/meituan'

const EMOJI_PAIRS = [
  ['微笑', 'smile'],
  ['撇嘴', 'grimace'],
  ['色', 'lust'],
  ['发呆', 'daze'],
  ['得意', 'triumph'],
  ['流泪', 'weep'],
  ['害羞', 'shy'],
  ['闭嘴', 'shutup'],
  ['睡', 'sleep'],
  ['大哭', 'cry'],
  ['尴尬', 'awkward'],
  ['发怒', 'rage'],
  ['调皮', 'naughty'],
  ['呲牙', 'grin'],
  ['惊讶', 'surprise'],
  ['难过', 'sad'],
  ['酷', 'cool'],
  ['冷汗', 'cold-sweat'],
  ['抓狂', 'crazy'],
  ['吐', 'vomit'],
  ['偷笑', 'snicker'],
  ['愉快', 'happy'],
  ['白眼', 'white-eye'],
  ['傲慢', 'arrogant'],
  ['饥饿', 'hungry'],
  ['困', 'sleepy'],
  ['惊恐', 'panic'],
  ['流汗', 'sweat'],
  ['憨笑', 'chuckle'],
  ['悠闲', 'relaxed'],
  ['奋斗', 'strive'],
  ['咒骂', 'curse'],
  ['疑问', 'doubt'],
  ['嘘', 'shush'],
  ['晕', 'dizzy'],
  ['疯了', 'crazy-face'],
  ['衰', 'bad-luck'],
  ['骷髅', 'skull'],
  ['敲打', 'knock'],
  ['再见', 'bye'],
  ['擦汗', 'wipe-sweat'],
  ['抠鼻', 'pick-nose'],
  ['鼓掌', 'applaud'],
  ['糗大了', 'shame'],
  ['坏笑', 'smirk'],
  ['左哼哼', 'hum-left'],
  ['右哼哼', 'hum-right'],
  ['哈欠', 'yawn'],
  ['鄙视', 'despise'],
  ['委屈', 'grievance'],
  ['快哭了', 'teary'],
  ['阴险', 'sly'],
  ['亲亲', 'kiss'],
  ['吓', 'scared'],
  ['可怜', 'pitiful'],
  ['菜刀', 'cleaver'],
  ['西瓜', 'watermelon'],
  ['啤酒', 'beer'],
  ['篮球', 'basketball'],
  ['乒乓', 'pingpong'],
  ['咖啡', 'coffee'],
  ['饭', 'rice'],
  ['猪头', 'pig-head'],
  ['玫瑰', 'rose'],
  ['凋谢', 'wilt'],
  ['嘴唇', 'lips'],
  ['爱心', 'heart'],
  ['心碎', 'broken-heart'],
  ['蛋糕', 'cake'],
  ['闪电', 'lightning'],
  ['炸弹', 'bomb'],
  ['刀', 'knife'],
  ['足球', 'football'],
  ['瓢虫', 'ladybug'],
  ['便便', 'poop'],
  ['月亮', 'moon'],
  ['太阳', 'sun'],
  ['礼物', 'gift'],
  ['拥抱', 'hug'],
  ['强', 'strong'],
  ['弱', 'weak'],
  ['握手', 'handshake'],
  ['胜利', 'victory'],
  ['抱拳', 'fist-bump'],
  ['勾引', 'beckon'],
  ['拳头', 'fist'],
  ['差劲', 'lame'],
  ['爱你', 'love-you'],
  ['NO', 'no'],
  ['OK', 'ok'],
]

const EMOJI_URL_MAP = {}
export const EMOJI_LIST = EMOJI_PAIRS.map(([name, file]) => {
	const url = `${EMOJI_LOCAL_BASE}/${file}.png`
	EMOJI_URL_MAP[name] = url
	return { name, url }
})

export function emojiUrl(name) {
	return EMOJI_URL_MAP[name] || ''
}

// 把文本里的 [表情名] 转成 rich-text 节点，图片尺寸按字号控制
export function renderEmojiNodes(text, size = 20) {
	const value = String(text || '')
	const nodes = []
	let buffer = ''
	let index = 0
	while (index < value.length) {
		if (value[index] === '[') {
			const end = value.indexOf(']', index + 1)
			if (end > index + 1) {
				const name = value.slice(index + 1, end)
				const url = EMOJI_URL_MAP[name]
				if (url) {
					if (buffer) {
						nodes.push({ type: 'text', text: buffer })
						buffer = ''
					}
					nodes.push({
						type: 'node',
						name: 'img',
						attrs: {
							src: url,
							style: `width:${size}px;height:${size}px;vertical-align:middle;margin:0 2px;`
						}
					})
					index = end + 1
					continue
				}
			}
		}
		buffer += value[index]
		index += 1
	}
	if (buffer) nodes.push({ type: 'text', text: buffer })
	return nodes
}
