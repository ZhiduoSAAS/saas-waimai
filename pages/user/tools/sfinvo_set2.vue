<template>
	<view>
		<service-notify />
		<view class="cont">
			<view>
				<u-gap height="10" ></u-gap>
				<view class="title">发票详情</view>
				<view class="cont-box">
					<u-form labelWidth="150rpx" >
						<u-form-item label="抬头类型" :borderBottom="true">
							<u-radio-group activeColor="#63be72" v-model="form.class">
								<u-radio :name="1" label="企业单位" />
								<u-radio :name="2" label="个人/非企业单位" style="margin-left: 40rpx;"  />
							</u-radio-group>
						</u-form-item>
						<u-form-item label="购方名称" :borderBottom="true">
							<u-input placeholder="请输入购方名称" v-model="form.name"></u-input>
						</u-form-item>
						<u-form-item label="购方税号" :borderBottom="true">
							<u-input placeholder="请输入购方税号" v-model="form.tax_no"></u-input>
						</u-form-item>
						<u-form-item label="更多内容">
							<u-input placeholder="填写备注、地址等" v-model="form.apply_remark"></u-input>
						</u-form-item>
						
						
					</u-form>
				</view>
			</view>
			<view>
				<u-gap height="10" ></u-gap>
				<view class="cont-box">
					<u-form labelWidth="150rpx" >
						
						<u-form-item label="总金额">
							<text style="color: #63be72;margin-right: 10rpx;">{{form.fee}}</text>元，共{{form.nums}}张
						</u-form-item>
						
						
					</u-form>
				</view>
			</view>
			
			<view>
				<u-gap height="10" ></u-gap>
				<view class="title">接收方式</view>
				<view class="cont-box">
					<u-form labelWidth="150rpx" >
						<u-form-item label="接收方式" :borderBottom="true">
							<u-radio-group activeColor="#63be72" v-model="form.acp">
								<u-radio :name="1" label="电子邮箱" />
								<u-radio :name="2" label="纸质邮寄" style="margin-left: 40rpx;" disabled  />
							</u-radio-group>
						</u-form-item>
						<u-form-item label="电子邮箱">
							<u-input placeholder="请输入电子邮箱" v-model="form.email"></u-input>
						</u-form-item>
						
						
					</u-form>
				</view>
			</view>
			
			<u-gap height="30" ></u-gap>
			<u-button throttleTime="2000" @click="doInvo" type="success" :customStyle="cust_btn" :disabled="!(form.email && form.name && (form.class == 1 ? form.tax_no : true))">提交</u-button>
		</view>
	</view>
</template>

<script>
import { go_back, toast } from '../../../common/js/function'
	export default {
		data() {
			return {
				cust_btn:{width:"710rpx" },
				form:{class:1,acp:1,oid:"",nums:1,fee:0},
				
				sbt_dis:true
			}
		},
		
		onLoad(e) {
			this.form.oid	=	e.oid
			this.form.nums	=	e.nums
			this.form.fee	=	e.fee
			if(e.oid) this.checkOrder(e.oid)
		},
		methods: {
			async checkOrder(oid){
				const res = await this.webapi.post('invoice/check', { oid })
				if(res.code !== 0){
					uni.showToast({ title: res.msg || '订单不可开票', icon: 'none' })
					setTimeout(() => uni.navigateBack(), 1200)
					return
				}
				const data = res.data || {}
				if(data.fee !== undefined) this.form.fee = data.fee
				if(data.nums !== undefined) this.form.nums = data.nums
			},
			doInvo(){
				this.webapi.post("invoice/apply", this.form).then( (res) => {
					toast(res.message)
					if(res.code == 0){
						go_back(1)
					} 
				})
			}
		}
	}
</script>

<style>
	page{
		background: #f3f3f3;
	}
	
	.cont1{
		
	}

	
	.title{
		margin-left: 30rpx;
		color: #adadad;
	}
	.cont-box{
		width: 691rpx;
		margin: 10rpx 0;
		background: #fefefe;
		padding:10rpx 30rpx;
	}

</style>
