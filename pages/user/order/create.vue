<template>
	<view class="create">
		<service-notify />
		<view class="address">
			<view style="display: flex;justify-content: center;">
				<view style="width:50%;background-color: #fff;line-height: 80rpx;border-top-left-radius: 10rpx;display: flex;justify-content: center;position: relative;" v-if="type==0">
					<u-icon name="/static/images/orders/ishansong.png" style="padding-right:10rpx;" size="22"></u-icon> 外卖配送
					<view style="position: absolute;top: 0;  right: 0;  width: 60rpx;  height: 80rpx;  overflow: hidden;  transform: skewX(38deg);  transform-origin: top left;  -ms-transform: skewX(38deg);  -ms-transform-origin: top left; -moz-transform: skewX(38deg);  -moz-transform-origin: top left;  -webkit-transform: skewX(38deg);  -webkit-transform-origin: top left;  -o-transform: skewX(38deg);  -o-transform-origin: top left;background: #fff;"></view>
				</view>
				<view style="width:50%;text-align: center;background:#e0f2e3;line-height: 80rpx;border-top-left-radius: 10rpx;" v-if="type==1" @click="type=0">同城闪送</view>
				<view style="width:50%;text-align: center;background:#e0f2e3;line-height: 80rpx;border-top-right-radius: 10rpx;"  v-if="type==0"  @click="type=1">到店自提</view>
				<view style="width:50%;background-color: #fff;line-height: 80rpx;display: flex;justify-content: center;position: relative;border-top-right-radius: 10rpx;" v-if="type==1">
					<u-icon name="/static/images/orders/store.png?v1" style="padding-right:10rpx;" size="20"></u-icon> 到店自提
					<view style="position: absolute;top: 0;  left: 0rpx;  width: 60rpx;  height: 80rpx;  overflow: hidden;  transform: skewX(-38deg);  transform-origin: top left;  -ms-transform: skewX(-38deg);  -ms-transform-origin: top left; -moz-transform: skewX(-38deg);  -moz-transform-origin: top left;  -webkit-transform: skewX(-38deg);  -webkit-transform-origin: top left;  -o-transform: skewX(-38deg);  -o-transform-origin: top left;background: #fff;"></view>
				</view>
			</view>
			<view style="display:flex;background: #fff;padding:0 20rpx 20rpx;border-bottom-left-radius: 10rpx;border-bottom-right-radius: 10rpx;" v-if="type==0" @click="addressShow=true">
				<view style="width: 90%;">
					<template v-if="address.id">
						<view style="display: flex;padding:20rpx 0;font-size:17px;align-items: center;">{{address.nick}} {{address.sex==1?'先生':'女士'}} <view style="padding-left: 20rpx;color: #555;font-size: 14px;">{{address.mobile}}</view></view>
						<view style="line-height: 1.5;color: #555;">{{address.gps_name}} {{address.plate}}</view>
					</template>
					<view v-else style="padding:30rpx 0;font-size:15px;color:#666;">请选择收货地址</view>
				</view>
				<view style="width: 10%;margin:0 auto;display: flex;justify-content: center;align-items: center;cursor: pointer;"><u-icon name="arrow-right" ></u-icon></view>
				
			</view>
			<view class="pick-card" v-if="type==1" @click="openStorePage">
				<view class="pick-main">
					<view class="pick-store" v-if="store.store_id">
						<view class="pick-name">{{ store.name }}</view>
						<view class="pick-row" v-if="store.address">{{ store.address }}</view>
						<view class="pick-row" v-if="store.phone">电话：{{ store.phone }}</view>
						<view class="pick-row" v-if="store.business_hours">营业时间：{{ store.business_hours }}</view>
					</view>
					<view class="pick-empty" v-else>请选择提货门店</view>
				</view>
				<u-icon name="arrow-right" color="#999" size="16"></u-icon>
			</view>
		</view>
		<view class="app">
			<!-- 商品列表 -->
			<view class="productlist ">
				<view class="productlist-title" v-if="type == 0" style="display:flex;align-items:center;">
					<store-switch style="width:100%;display:block;" :full="true" :store="store" :lat="address.gps_lat" :lng="address.gps_lng" @change="onStoreChange"></store-switch>
				</view>
				<view v-if="type == 0 && store.address" style="padding:0 10rpx 8rpx;color:#888;font-size:12px;">{{store.address}}</view>
				<view v-if="type == 0 && store.business_hours" style="padding:0 10rpx 16rpx;color:#999;font-size:12px;">营业时间：{{store.business_hours}}</view>
				<view class="store-divider" v-if="type == 0"></view>
				<view class="item" v-for="(res,i) in products" :key="i">
					<view><u-image :src="itemImage(res)" width="160rpx"
							height="160rpx"></u-image></view>
					<view class="info">
						<view class="name">{{res.name}}</view>
						<view class="sku">{{ skuLabel(res) }}</view>
						<view class="price">
							<view class="f">￥{{itemPrice(res)}}</view>
							<view class="old" v-if="itemOldPrice(res)">￥{{itemOldPrice(res)}}</view>
						</view>
						<view class="number">
							x {{res.num}}
						</view>
					</view>
				</view>
			</view>
			<!-- 贺卡订单备注手机 -->
			<view class="cards">
				<view class="item" @click="openDelivery">
					<view class="name">{{ type == 0 ? '送达时间' : '提货时间' }}</view>
					<view class="value">
						<view>{{ deliveryText }}</view>
						<u-icon name='arrow-right' color='#666' size='14'></u-icon>
					</view>
				</view>
				<view class="item" @click="openPhone">
					<view class="name">您的电话</view>
					<view class="value">
						<view v-if="form.phone">{{ form.phone }}</view>
						<view v-else class="d">点击填写手机号</view>
						<u-icon name='arrow-right' color='#666' size='14'></u-icon>
					</view>
				</view>
				<navigator hover-class="none" :url="'./greetings?d='+form.greetings" class="item">
					<view class="name">卡片内容</view>
					<view class="value">
						<view class="d" v-if="form.greetings==''">
							说点什么表达下心意吧
						</view>
						<view v-else>
							{{form.greetings}}
						</view>
						<u-icon name='arrow-right' color='#666' size='14'></u-icon>
					</view>
				</navigator>
				<navigator hover-class="none" :url="'./notes?d='+form.notes" class="item">
					<view class="name">订单备注</view>
					<view class="value">
						<view class="d" v-if="form.notes==''">
							有什么想给商家说的
						</view>
						<view v-else>
							{{form.notes}}
						</view>
						<u-icon name='arrow-right' color='#666' size='14'></u-icon>
					</view>
				</navigator>
			</view>
			<!-- 费用 -->
			<view class="cards">
				<view class="item" v-if="type == 0">
					<view class="name">配送费</view>
					<view class="value">
						<text v-if="delivery_fee > 0">￥{{delivery_fee.toFixed(2)}}</text>
						<text v-else>免配送费</text>
						<text v-if="distance_m > 0" style="color:#999;font-size:12px;margin-left:8rpx;">（{{(distance_m/1000).toFixed(1)}}km）</text>
					</view>
				</view>
				<view class="item" v-if="type == 0 && min_order > 0">
					<view class="name">起送价</view>
					<view class="value">￥{{min_order.toFixed(2)}}</view>
				</view>
				<view class="item" @click="openCoupons">
					<view class="name">优惠券</view>
					<view class="value">
						<text v-if="coupon_id">-￥{{ coupon_amount.toFixed(2) }}</text>
						<text v-else class="d">{{ usableCoupons.length ? '请选择优惠券' : '暂无可用' }}</text>
						<u-icon name='arrow-right' color='#666' size='14'></u-icon>
					</view>
				</view>
			</view>
		</view>
		<user-address ref="address" :show="addressShow" :aid='aid' @close="addressClose" @select="addressSelect" @edit="addressEdit"></user-address>
		
		<view class="btm-box">
			<view class="btm-area">
				<view class="total-info">
					<text class="total-label">合计</text>
					<text class="total-price">￥{{ payable.toFixed(2) }}</text>
				</view>
				<view class="btn-pay" @click="createOrder">立即支付</view>
			</view>
		</view>

		<u-popup :show="couponShow" mode="bottom" :closeable="true" :safe-area-inset-bottom="true" @close="couponShow=false">
			<view class="coupon-panel">
				<view class="coupon-title">选择优惠券</view>
				<scroll-view scroll-y class="coupon-scroll">
					<view class="coupon-item" v-for="c in usableCoupons" :key="c.id" :class="{active: coupon_id === c.id}" @click="selectCoupon(c)">
						<view class="coupon-val">￥{{ Number(c.value || 0).toFixed(2) }}</view>
						<view class="coupon-info">
							<view class="cname">{{ c.name }}</view>
							<view class="muted">满￥{{ Number(c.min_amount || 0).toFixed(2) }}可用</view>
							<view class="muted" v-if="c.expire_at">{{ c.expire_at }} 到期</view>
						</view>
						<u-icon v-if="coupon_id === c.id" name="checkmark-circle-fill" color="#63be72" size="20"></u-icon>
					</view>
					<view class="coupon-none" @click="selectCoupon(null)">不使用优惠券</view>
				</scroll-view>
			</view>
		</u-popup>

		<u-popup :show="deliveryShow" mode="bottom" :closeable="true" :safe-area-inset-bottom="true" @close="deliveryShow=false">
			<view class="delivery-panel">
				<view class="delivery-title">{{ type == 0 ? '选择预计送达时间' : '选择提货时间' }}</view>
				<view class="delivery-hours" v-if="store.business_hours">营业时间 {{ store.business_hours }}</view>
				<view class="delivery-body">
					<scroll-view scroll-y class="days">
						<view v-for="(d,i) in days" :key="d.dateStr" class="day" :class="{active: i===dayIndex}" @click="selectDay(i)">
							<text>{{d.label}}</text>
							<text class="week">{{d.week}}</text>
						</view>
					</scroll-view>
					<scroll-view scroll-y class="slots">
						<view v-for="(s,i) in slots" :key="i" class="slot" :class="{active: i===slotIndex}" @click="slotIndex=i">
							<view>
								<view class="slot-label">{{s.label}}</view>
								<view class="slot-sub" v-if="s.sub">{{s.sub}}</view>
							</view>
							<u-icon v-if="i===slotIndex" name="checkmark-circle-fill" color="#63be72" size="20"></u-icon>
						</view>
					</scroll-view>
				</view>
				<view class="delivery-confirm">
					<u-button color="#63be72" shape="circle" text="确定" @click="confirmDelivery"></u-button>
				</view>
			</view>
		</u-popup>

		<u-popup :show="phoneShow" mode="bottom" :closeable="true" :safe-area-inset-bottom="true" @close="phoneShow=false">
			<view class="phone-panel">
				<view class="phone-title">填写手机号</view>
				<view class="phone-input">
					<u--input v-model="phoneInput" type="number" maxlength="11" placeholder="请输入手机号" border="surround"></u--input>
				</view>
				<button class="wx-phone-btn" open-type="getPhoneNumber" hover-class="none" @getphonenumber="onGetPhoneNumber">
					<u-icon name="weixin-fill" size="18" color="#63be72"></u-icon>
					获取微信手机号
				</button>
				<view class="phone-actions">
					<view class="phone-btn cancel" @click="phoneShow=false">取消</view>
					<view class="phone-btn confirm" @click="confirmPhone">确定</view>
				</view>
			</view>
		</u-popup>
	</view>
</template>

<script>
	import UserAddress from '@/components/UserAddress.vue'
	import StoreSwitch from '@/components/StoreSwitch.vue'
	import {toast} from '@/common/js/function.js'
	import { enrichSkuNames, skuNameOf, skuLabel as skuText } from '@/common/js/sku.js'
	export default {
		components: {
			UserAddress,
			StoreSwitch
		},
		data() {
			return {
				data:{},
				aid:0,
				type:0,
				products:[],
				addressShow:false,
				address:{},
				// 带上其它页面已选择/最近的门店
				store: uni.getStorageSync('uni.store') || {},
				delivery_fee:0,delivery_distance:0,
				delivery_rule:{},min_order:0,distance_m:0,lastDeliveryKey:'',lastCouponFetch:0,
				
				amount:0,
				coupon_amount:0,
				coupons:[],
				coupon_id:0,
				couponTouched:false,
				couponShow:false,
				form:{
					greetings:'',
					phone:"",
					notes:"",
					delivery_type:'now',
					delivery_time:'',
					delivery_time_text:'立即送出',
					pickup_type:'',
					pickup_time:'',
					pickup_time_text:'',
				},
				profile:{},
				phoneShow:false,
				phoneInput:"",
				// 送达时间选择
				deliveryShow:false,
				days:[],
				slots:[],
				dayIndex:0,
				slotIndex:0,
				confirmedDay:0,
				confirmedSlot:0,
				confirmedLabel:'立即送出',
				confirmedValue:'',
				confirmedType:'now',
				confirmedDateStr:'',
				deliveryConfirmed:false
				
			}
		},
		computed:{
			storeId(){
				return (this.store && this.store.store_id) || 0
			},
			addrKey(){
				const a = this.address || {}
				return a.gps_lat && a.gps_lng ? a.gps_lat + ',' + a.gps_lng : ''
			},
			deliveryText(){
				if(this.confirmedType === 'now'){
					if(this.type == 0){
						const estimate = this.immediateEstimate()
						return estimate ? ('立即送出 预计约 ' + estimate + ' 送达') : '立即送出'
					}
					return '立即自提'
				}
				return this.confirmedLabel || (this.type == 0 ? '立即送出' : '立即自提')
			},
			itemsAmount(){
				return (this.products || []).reduce((sum, item) => {
					return sum + Number(this.itemPrice(item)) * Number(item.num || 1)
				}, 0)
			},
			payable(){
				const fee = this.type == 0 ? Number(this.delivery_fee || 0) : 0
				return Math.max(0, this.itemsAmount + fee - Number(this.coupon_amount || 0))
			},
			usableCoupons(){
				const amount = this.itemsAmount
				const now = Date.now()
				return (this.coupons || []).filter(c => {
					// 仅未使用状态可选（0 未使用；1 已使用；2 已过期）
					if(c.status !== undefined && c.status !== null && Number(c.status) !== 0) return false
					if(Number(c.min_amount || 0) > amount) return false
					if(c.expire_at){
						const t = new Date(String(c.expire_at).replace(/-/g, '/')).getTime()
						if(isFinite(t) && t < now) return false
					}
					return true
				})
			}
		},
		watch:{
			storeId(){
				this.calcDelivery()
				this.buildDays()
				this.refreshDefaultDelivery()
			},
			addrKey(){
				this.calcDelivery()
			},
			type(){
				this.calcDelivery()
			},
			itemsAmount(){
				this.autoSelectCoupon()
			},
			coupons(){
				this.autoSelectCoupon()
			}
		},
		onLoad(e) {
			// 未选门店时自动定位并选择第一个门店
			this.webapi.ensureStore().then(store => {
				if(store && !this.storeId){
					this.store = store
				}
			})
			if(e.data){
				this.data=JSON.parse(e.data)
				this.precreate()
				if(this.aid){
					this.getaddrinfo().then(res=>{
						if(res.code==0 && res.data){
							this.address=res.data
						}
					})
				}else{
					this.loadDefaultAddress()
				}
			}
			this.buildDays()
			this.refreshDefaultDelivery()
			this.fetchProfile()
			this.loadCoupons()
			uni.$on('greetingsEvent', (data) => {
				this.form.greetings=data.context
			});
			uni.$on('notesEvent', (data) => {
				this.form.notes=data.context
			});
			uni.$on('storeChanged', this.onStoreChanged)
		},
		onUnload() {
		    uni.$off('greetingsEvent');
		    uni.$off('notesEvent');
		    uni.$off('storeChanged', this.onStoreChanged)
		},
		onShow(){
			// 每次进入/返回本页都重新读取优惠券
			this.loadCoupons()
			// 从新增/编辑地址返回时，刷新地址选择弹窗列表
			if(this.addressShow && this.$refs.address && this.$refs.address.init){
				this.$refs.address.init()
			}
		},
		methods: {
			pickImage(value){
				if(!value) return ''
				if(Array.isArray(value)) return this.pickImage(value[0])
				if(typeof value === 'string') return value.split(',')[0].trim()
				if(typeof value === 'object') return this.pickImage(value.url || value.src || value.image || '')
				return ''
			},
			itemImage(item){
				if(!item) return ''
				const fields = [
					item.image, item.thumb, item.thumb_url, item.image_url,
					item.cover, item.pic, item.img, item.goods_image, item.goods_thumb,
					item.goods_img, item.sku_image, item.sku_thumb, item.product_image, item.images
				]
				for(let i=0;i<fields.length;i++){
					const url = this.pickImage(fields[i])
					if(url) return url
				}
				return ''
			},
			skuLabel(item){
				return skuText(item)
			},
			itemPrice(item){
				const act = Number((item && item.act_price) || 0)
				const price = Number((item && item.price) || 0)
				return Number(act > 0 ? act : price).toFixed(2)
			},
			itemOldPrice(item){
				const act = Number((item && item.act_price) || 0)
				const price = Number((item && item.price) || 0)
				return act > 0 && price > act ? price.toFixed(2) : ''
			},
			// 账号已有手机号时自动填充
			async fetchProfile(){
				const ok = await this.webapi.checkLogin()
				if(!ok) return
				const res = await this.webapi.post('user/profile')
				if(res.code == 0 && res.data){
					this.profile = res.data
					if(!this.form.phone){
						this.form.phone = res.data.mobile || res.data.phone || ''
					}
				}
			},
			openPhone(){
				this.phoneInput = this.form.phone || ''
				this.phoneShow = true
			},
			confirmPhone(){
				const phone = (this.phoneInput || '').trim()
				if(!/^1\d{10}$/.test(phone)){
					toast('请输入正确的手机号')
					return
				}
				this.form.phone = phone
				this.phoneShow = false
			},
			onGetPhoneNumber(e){
				const detail = e.detail || {}
				if(detail.errMsg && detail.errMsg.indexOf('ok') === -1){
					return
				}
				// 旧版本可能直接返回手机号
				if(detail.phoneNumber){
					this.phoneInput = detail.phoneNumber
					this.form.phone = detail.phoneNumber
					this.phoneShow = false
					return
				}
				// 新版返回 code，交给后端换取手机号
				if(detail.code){
					this.getPhoneByCode(detail.code)
				}
			},
			// 后端契约：POST account/phone { code } -> { code:0, data:{ phone } }
			async getPhoneByCode(code){
				uni.showLoading({ title: '获取中...' })
				// 下单场景只校验并返回手机号，不做绑定；绑定在「我的」页执行
				const res = await this.webapi.post('account/phone', { code })
				uni.hideLoading()
				if(res.code === 0 && res.data){
					const phone = typeof res.data === 'string'
						? res.data
						: (res.data.phone || res.data.mobile || '')
					if(phone){
						this.phoneInput = phone
						this.form.phone = phone
						this.profile.mobile = phone
						this.phoneShow = false
						return
					}
				}
				toast(res.errmsg || res.msg || '获取手机号失败，请手动输入')
			},
			// precreate 未返回图片时，按 pid 回查商品详情补图
			async enrichProductImages(){
				const list = this.products || []
				const input = Array.isArray(this.data) ? this.data : []
				for(let i=0;i<list.length;i++){
					const item = list[i]
					const needImage = !this.itemImage(item)
					const needPrice = !(Number(item.act_price) > 0)
					const needName = !skuNameOf(item)
					if(!needImage && !needPrice && !needName) continue
					const pid = item.pid || item.goods_id || item.product_id || (input[i] && input[i].pid)
					if(!pid) continue
					const detail = await this.webapi.post('product/index',{pid})
					if(!(detail && detail.code === 0 && detail.data)) continue
					if(needImage){
						const url = this.pickImage(detail.data.thumb) || this.pickImage(detail.data.images)
						if(url) this.$set(item, 'thumb', url)
					}
					// 用商品详情中的 SKU 折扣价补全展示
					const skus = detail.data.skus || []
					const skuId = item.sku_id || (input[i] && input[i].sku_id)
					const sku = skus.find(s => String(s.sku_id) === String(skuId)) || skus[0] || {}
					if(needName && sku.name){
						this.$set(item, 'sku_name', sku.name)
					}
					if(Number(sku.act_price) > 0){
						this.$set(item, 'act_price', sku.act_price)
						if(!item.price) this.$set(item, 'price', sku.price)
					} else if(!item.price && sku.price){
						this.$set(item, 'price', sku.price)
					}
				}
			},
			addressClose(){
				this.addressShow=false
			},
			async getaddrinfo(){
				const res= await this.webapi.post("user/address",{action:'info',id:this.aid})
				return res
			},
			// 默认选中第一个（或默认）地址
			loadDefaultAddress(){
				this.webapi.get('user/address').then(res=>{
					if(res.code==0 && res.list && res.list.length){
						const list = res.list
						const def = list.find(a => a.is_default == 1 || a.default == 1) || list[0]
						this.address = def
						this.aid = def.id
						// 列表字段不全时再取一次详情
						this.getaddrinfo().then(r=>{
							if(r.code==0 && r.data) this.address = r.data
							this.precreate()
						})
					}
				})
			},
			addressSelect(id){
				this.addressShow=false
				this.aid=id
				this.getaddrinfo().then(res=>{
					this.address=res.data
					this.precreate()
				});
			},
			addressEdit(id){
				this.aid=id
				
				uni.navigateTo({
					url:'/pages/user/address/edit?id='+id
				})
			},
			// 按门店配送规则计算配送费
			calcDelivery(){
				if(this.type != 0){
					this.delivery_fee = 0
					this.distance_m = 0
					return
				}
				if(!this.storeId || !this.address.gps_lat || !this.address.gps_lng) return
				const key = this.storeId + '|' + this.address.gps_lat + '|' + this.address.gps_lng
				if(key === this.lastDeliveryKey) return
				this.lastDeliveryKey = key
				const distance = this.distanceMeters(
					this.store.lat, this.store.lng,
					this.address.gps_lat, this.address.gps_lng
				)
				this.distance_m = distance
				this.webapi.get('store/delivery-rule',{store_id:this.storeId}).then(res=>{
					if(res.code==0 && res.data){
						this.delivery_rule = res.data
						this.min_order = Number(res.data.min_order || 0)
						this.delivery_fee = this.feeForDistance(distance, res.data.tiers || [])
					}
				})
			},
			// 两点间距离（米）
			distanceMeters(lat1,lng1,lat2,lng2){
				const rad = v => Number(v) * Math.PI / 180
				const R = 6371000
				const dLat = rad(lat2) - rad(lat1)
				const dLng = rad(lng2) - rad(lng1)
				const sLat = Math.sin(dLat / 2)
				const sLng = Math.sin(dLng / 2)
				const a = sLat * sLat + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * sLng * sLng
				return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
			},
			// 按距离区间取配送费（元）
			feeForDistance(distance,tiers){
				for(let i=0;i<tiers.length;i++){
					const t = tiers[i]
					const min = Number(t.min_m || 0)
					const max = Number(t.max_m || 0)
					if(distance >= min && (max === 0 || distance < max)){
						return Number(t.fee_cent || 0) / 100
					}
				}
				return 0
			},
			// 送达时间选择
			pad(n){
				return ('0' + n).slice(-2)
			},
			fmtTime(minutes){
				const h = Math.floor(minutes / 60) % 24
				const m = minutes % 60
				return this.pad(h) + ':' + this.pad(m)
			},
			businessMinutes(){
				const text = (this.store && this.store.business_hours) || '08:00-22:00'
				const m = String(text).match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/)
				if(!m) return { start: 8 * 60, end: 22 * 60 }
				let start = Number(m[1]) * 60 + Number(m[2])
				let end = Number(m[3]) * 60 + Number(m[4])
				if(end <= start) end += 1440
				return { start, end }
			},
			buildDays(){
				const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
				const now = new Date()
				const days = []
				for(let i=0;i<7;i++){
					const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
					const label = i === 0 ? '今天' : (i === 1 ? '明天' : (d.getMonth() + 1) + '月' + d.getDate() + '日')
					days.push({
						label,
						week: '(' + week[d.getDay()] + ')',
						dateStr: d.getFullYear() + '-' + this.pad(d.getMonth() + 1) + '-' + this.pad(d.getDate()),
						isToday: i === 0
					})
				}
				// 今天已过营业时间则不展示
				const { end } = this.businessMinutes()
				const nowMin = now.getHours() * 60 + now.getMinutes()
				if(days.length && nowMin >= end) days.shift()
				this.days = days
				// 同步已确认日期的索引
				if(this.confirmedDateStr){
					const idx = days.findIndex(d => d.dateStr === this.confirmedDateStr)
					if(idx > -1){
						this.confirmedDay = idx
						this.confirmedSlot = Math.min(this.confirmedSlot, Math.max(0, this.slotsFor(idx).length - 1))
					} else {
						this.confirmedDateStr = ''
						this.deliveryConfirmed = false
					}
				}
			},
			// 立即送达预估：20 分钟 + 3 分钟/公里（距离向上取整公里），不低于 35 分钟
			immediateEstimate(){
				const { start, end } = this.businessMinutes()
				const now = new Date()
				const nowMin = now.getHours() * 60 + now.getMinutes()
				if(nowMin >= end) return ''
				const km = Math.max(1, Math.ceil(Number(this.distance_m || 0) / 1000))
				const minutes = Math.max(35, 20 + 3 * km)
				const base = Math.max(nowMin, start)
				const arrive = base + minutes
				return this.pad(Math.floor(arrive / 60) % 24) + ':' + this.pad(arrive % 60)
			},
			slotsFor(index){
				const day = this.days[index]
				if(!day) return []
				const { start, end } = this.businessMinutes()
				const slots = []
				let from = start
				if(day.isToday){
					const now = new Date()
					const nowMin = now.getHours() * 60 + now.getMinutes()
					// 已过营业时间，今天不可选
					if(nowMin >= end) return []
					const estimate = this.immediateEstimate()
					slots.push({
						label: this.type == 0 ? '立即送出' : '立即自提',
						sub: this.type == 0
							? (estimate ? '预计约 ' + estimate + ' 送达' : '尽快为您送达')
							: '尽快为您备货',
						value: 'now'
					})
					from = Math.max(start, Math.ceil((nowMin + 30) / 30) * 30)
				}
				for(let m=from;m+30<=end;m+=30){
					slots.push({
						label: this.fmtTime(m) + '-' + this.fmtTime(m + 30),
						sub: '',
						value: day.dateStr + ' ' + this.fmtTime(m)
					})
				}
				return slots
			},
			buildSlots(index){
				this.slots = this.slotsFor(index)
			},
			// 今天停业时，默认选中明天第一个可预约时段
			refreshDefaultDelivery(){
				if(this.deliveryConfirmed || !this.days.length) return
				const first = this.days[0]
				const firstSlots = this.slotsFor(0)
				if(first.isToday && firstSlots.length){
					this.confirmedDay = 0
					this.confirmedSlot = 0
					this.confirmedType = 'now'
					this.confirmedValue = ''
					this.confirmedLabel = this.type == 0 ? '立即送出' : '立即自提'
					this.confirmedDateStr = first.dateStr
					return
				}
				for(let i=0;i<this.days.length;i++){
					const slots = this.slotsFor(i)
					if(slots.length){
						this.confirmedDay = i
						this.confirmedSlot = 0
						this.confirmedType = 'reserve'
						this.confirmedValue = slots[0].value
						this.confirmedLabel = this.days[i].label + ' ' + slots[0].label
						this.confirmedDateStr = this.days[i].dateStr
						return
					}
				}
			},
			openDelivery(){
				if(!this.days.length) this.buildDays()
				this.dayIndex = this.confirmedDay
				this.buildSlots(this.dayIndex)
				// 若当前天不可选，自动跳到下一个有可约时段的日子
				if(!this.slots.length){
					for(let i=this.dayIndex+1;i<this.days.length;i++){
						if(this.slotsFor(i).length){
							this.dayIndex = i
							this.buildSlots(i)
							break
						}
					}
				}
				this.slotIndex = Math.min(this.confirmedSlot, Math.max(0, this.slots.length - 1))
				this.deliveryShow = true
			},
			selectDay(i){
				this.dayIndex = i
				this.buildSlots(i)
				this.slotIndex = 0
			},
			confirmDelivery(){
				const day = this.days[this.dayIndex]
				const slot = this.slots[this.slotIndex]
				if(!day || !slot) return
				this.deliveryConfirmed = true
				this.confirmedDay = this.dayIndex
				this.confirmedSlot = this.slotIndex
				this.confirmedDateStr = day.dateStr
				if(slot.value === 'now'){
					this.confirmedLabel = this.type == 0 ? '立即送出' : '立即自提'
					this.confirmedValue = ''
					this.confirmedType = 'now'
				} else {
					this.confirmedLabel = day.label + ' ' + slot.label
					this.confirmedValue = slot.value
					this.confirmedType = 'reserve'
				}
				this.deliveryShow = false
			},
			loadCoupons(){
				// 1 秒内去重，避免 onLoad + onShow 重复请求
				const now = Date.now()
				if(this.lastCouponFetch && now - this.lastCouponFetch < 1000) return
				this.lastCouponFetch = now
				this.webapi.get('coupon/list').then(res => {
					if(res.code == 0 && res.data){
						this.coupons = res.data.list || []
						this.autoSelectCoupon()
					}
				})
			},
			openCoupons(){
				this.validateCoupon()
				this.couponShow = true
			},
			validateCoupon(){
				if(!this.coupon_id) return
				const valid = this.usableCoupons.some(c => c.id === this.coupon_id)
				if(!valid){
					this.coupon_id = 0
					this.coupon_amount = 0
				}
			},
			// 自动匹配优惠最大的可用券（用户手动选择后不再自动覆盖）
			autoSelectCoupon(){
				if(this.couponTouched) return
				let best = null
				;(this.usableCoupons || []).forEach(c => {
					const v = Number(c.value || 0)
					if(v > 0 && (!best || v > Number(best.value || 0))){
						best = c
					}
				})
				if(best){
					this.coupon_id = best.id
					this.coupon_amount = Number(best.value || 0)
				} else {
					this.coupon_id = 0
					this.coupon_amount = 0
				}
			},
			selectCoupon(coupon){
				this.couponTouched = true
				if(!coupon){
					this.coupon_id = 0
					this.coupon_amount = 0
					this.couponShow = false
					return
				}
				this.coupon_id = coupon.id
				this.coupon_amount = Number(coupon.value || 0)
				this.couponShow = false
			},
			onStoreChange(store){
				this.store = store
			},
			onStoreChanged(store){
				this.store = store
			},
			openStorePage(){
				let url = '/pages/store/index'
				const a = this.address || {}
				if(a.gps_lat && a.gps_lng) url += '?lat=' + a.gps_lat + '&lng=' + a.gps_lng
				uni.navigateTo({ url })
			},
			
			precreate(){
				if(!this.data) return
				const payload = {
					action: 'precreate',
					data: JSON.stringify(this.data),
					aid: this.aid || 0,
					type: this.type || 0
				}
				return this.webapi.post('order/precreate', payload).then(res => {
					if(res.code != 0) return
					this.products = res.list || []
					this.amount = res.amount
					enrichSkuNames(this, this.products)
					this.enrichProductImages()
				})
			},
			createOrder(){
				if(!this.store || !this.store.store_id){
					toast('请选择门店')
					return
				}
				if(this.type==0){
					if(!this.address.id){
						this.addressShow=true
						toast('请先选择收货地址')
						return
					}
					if(Number(this.amount || 0) < Number(this.min_order || 0)){
						toast('未达到起送价￥' + Number(this.min_order || 0).toFixed(2))
						return
					}
				}
				if(this.type == 1){
					this.form.pickup_type = this.confirmedType
					this.form.pickup_time = this.confirmedValue
					this.form.pickup_time_text = this.confirmedType === 'now'
						? '立即自提'
						: (this.confirmedLabel || '')
					this.form.delivery_type = ''
					this.form.delivery_time = ''
					this.form.delivery_time_text = ''
				} else {
					this.form.delivery_type = this.confirmedType
					this.form.delivery_time = this.confirmedValue
					this.form.delivery_time_text = this.confirmedLabel
					this.form.pickup_type = ''
					this.form.pickup_time = ''
					this.form.pickup_time_text = ''
				}
				this.validateCoupon()
				this.form.coupon_id = this.coupon_id || 0
				this.form.data	=	JSON.stringify(this.data)
				this.form.aid	=	this.aid
				this.form.type	=	this.type
			
				this.webapi.post("order/create",this.form).then(res=>{
					if(res.code != 0) return toast(res.message || '未捕获到异常')
					const d = res.data || {}
					let url = "/pages/user/order/pay?oid=" + (d.order_number || d.oid || '') +
						"&price=" + (d.price || this.payable.toFixed(2))
					if(d.pay_expire_at) url += "&payend=" + d.pay_expire_at
					if(d.pay_expire_text) url += "&payendtext=" + encodeURIComponent(d.pay_expire_text)
					uni.navigateTo({ url })
				})
			},
		}
	}
</script>

<style lang="scss">
	page{background: #F7F8FA;}
	.address{padding:20rpx 20rpx 30rpx; background: linear-gradient(to bottom, #63be72 0%, #F7F8FA 100%);font-size:15px;color: #444;}
	.create .cards{font-size: 15px;
		background: #fff;border-radius:10rpx;margin-top:20rpx;color: #333;
		.item{display: flex;border-bottom: 1px solid #f0f0f0;padding:20rpx;align-items: center;justify-content: space-between;cursor: pointer;
			.value{display: flex;align-items: center;
				.u-icon{padding-left:6rpx;}
				.d{color: var(--UI-FG-2);}
			}
		}
	}
	.productlist {
		background-color: #fff;
		padding: 0 10px;
		.store-divider{
			height: 1rpx;
			background: #f0f0f0;
			margin: 0 -20rpx;
		}
		.productlist-title{padding:20rpx 10rpx;font-weight: 600;}
		.item {
			display: flex;
			font-size: 14px;
			align-items: center;
			padding: 10px 0;
			border-bottom: 1px solid #f0f0f0;
	
			.info {
				position: relative;
				padding: 0 10px;
	
				.name {
					line-height: 1.5;
					display: -webkit-box;
					-webkit-box-orient: vertical;
					-webkit-line-clamp: 2;
					overflow: hidden;
					text-overflow: ellipsis;
					width: 100%;
				}
	
				.sku {
					background: #e0f2e3;
					display: inline-block;
					padding: 2px 5px;
					margin-bottom: 5px;
					font-size: 12px;
					color: #63be72;
				}
	
				.price {
					display: flex;
					color: #63be72;
	
					.old {
						text-decoration: line-through;
						color: #999;
						display: inline-block;
						font-size: 12px;
						margin-left: 12rpx;
					}
				}
	
				.number {
					right: 0;
					bottom: 0px;
					position: absolute;
				}
			}
		}
	
		.item:last-child {
			border: none;
		}
	}
	
	.create{
		padding-bottom: calc(140rpx + env(safe-area-inset-bottom));
	}

	.btm-box{
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 100;
		background: #FFF;
		padding: 20rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
		box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, .06);
	}

	.btm-area{
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.total-info{
		display: flex;
		align-items: baseline;

		.total-label{
			font-size: 26rpx;
			color: #666;
			margin-right: 8rpx;
		}

		.total-price{
			color: #FF4746;
			font-size: 40rpx;
			font-weight: 600;
		}
	}

	.btn-pay{
		background: linear-gradient(90deg, #63be72, #4caf5d);
		padding: 0 60rpx;
		height: 80rpx;
		line-height: 80rpx;
		color: #FFF;
		font-size: 30rpx;
		font-weight: 600;
		border-radius: 40rpx;
		box-shadow: 0 6rpx 16rpx rgba(99, 190, 114, .35);
	}

	.phone-panel{
		padding: 30rpx 30rpx 20rpx;
	}
	.phone-title{
		text-align: center;
		font-size: 32rpx;
		font-weight: 600;
		margin-bottom: 24rpx;
	}
	.phone-input{
		margin-bottom: 24rpx;
	}
	.wx-phone-btn{
		display: flex;
		align-items: center;
		justify-content: center;
		height: 80rpx;
		line-height: 80rpx;
		border-radius: 40rpx;
		background: #e0f2e3;
		color: #63be72;
		font-size: 28rpx;
		border: none;
		margin-bottom: 30rpx;
		&::after{
			border: none;
		}
	}
	.phone-actions{
		display: flex;
	}
	.phone-btn{
		flex: 1;
		height: 84rpx;
		line-height: 84rpx;
		text-align: center;
		border-radius: 42rpx;
		font-size: 30rpx;
	}
	.phone-btn.cancel{
		background: #f0f0f0;
		color: #666;
		margin-right: 20rpx;
	}
	.phone-btn.confirm{
		background: #63be72;
		color: #fff;
	}

	.delivery-panel{
		padding: 24rpx 0 20rpx;
	}
	.delivery-title{
		text-align: center;
		font-size: 32rpx;
		font-weight: 600;
		padding-bottom: 20rpx;
	}
	.delivery-body{
		display: flex;
		height: 520rpx;
	}
	.days{
		width: 220rpx;
		background: #f7f8fa;
	}
	.delivery-hours{
		text-align: center;
		font-size: 22rpx;
		color: #999;
		margin-top: -10rpx;
		padding-bottom: 16rpx;
	}
	.day{
		padding: 26rpx 16rpx;
		font-size: 26rpx;
		font-weight: 400;
		color: #333;
		text-align: center;

		&.active{
			background: #fff;
			color: #63be72;
			font-weight: 400;
		}

		.week{
			font-size: 22rpx;
			font-weight: 400;
			margin-left: 4rpx;
		}
	}
	.slots{
		flex: 1;
		background: #fff;
	}
	.slot{
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 24rpx;
		border-bottom: 1rpx solid #f5f5f5;
		font-size: 26rpx;

		.slot-label{
			color: #333;
			font-weight: 400;
		}

		.slot-sub{
			font-size: 22rpx;
			color: #999;
			font-weight: 400;
			margin-top: 4rpx;
		}

		&.active .slot-label{
			color: #63be72;
			font-weight: 400;
		}
	}
	.delivery-confirm{
		padding: 24rpx 30rpx 10rpx;
	}

	.coupon-panel{
		padding: 24rpx 0 20rpx;
	}
	.coupon-title{
		text-align: center;
		font-size: 32rpx;
		font-weight: 600;
		padding-bottom: 20rpx;
	}
	.coupon-scroll{
		max-height: 60vh;
		padding: 0 24rpx;
		box-sizing: border-box;
	}
	.coupon-item{
		display: flex;
		align-items: center;
		padding: 24rpx 0;
		border-bottom: 1rpx solid #f5f5f5;

		.coupon-val{
			width: 170rpx;
			color: #FF4746;
			font-size: 34rpx;
			font-weight: 600;
		}

		.coupon-info{
			flex: 1;
			min-width: 0;

			.cname{
				font-size: 28rpx;
				color: #333;
			}

			.muted{
				font-size: 22rpx;
				color: #999;
				margin-top: 4rpx;
			}
		}

		&.active .cname{
			color: #63be72;
		}
	}
	.coupon-none{
		text-align: center;
		padding: 30rpx 0;
		color: #666;
		font-size: 28rpx;
	}

	.pick-card{
		display: flex;
		align-items: center;
		background: #fff;
		padding: 0 20rpx 24rpx;
		border-bottom-left-radius: 10rpx;
		border-bottom-right-radius: 10rpx;

		.pick-main{
			flex: 1;
			min-width: 0;
		}
	}

	.pick-store{
		padding: 20rpx 0;

		.pick-name{
			font-size: 30rpx;
			font-weight: 600;
			color: #333;
		}

		.pick-row{
			color: #666;
			font-size: 24rpx;
			margin-top: 8rpx;
			line-height: 1.5;
		}
	}
	.pick-empty{
		padding: 30rpx 0;
		color: #666;
		font-size: 28rpx;
	}
</style>
