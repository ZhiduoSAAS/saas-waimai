# 智朵外卖小程序（mp-waimai）

智朵 SaaS 外卖/鲜花场景的微信小程序端，支持门店切换、商品浏览、规格选择、购物车、外卖配送与到店自提下单、优惠券、支付、订单与售后、发票、邀请返现、个人中心等完整交易链路。

## 相关链接

- 项目介绍：<https://www.zhiduo.net.cn/waimai>
- 接口文档：<https://www.zhiduo.net.cn/waimai/docs/>
- 租户申请：<https://saas.zhiduo.net.cn/>

## 技术栈

- **uni-app（Vue 2）**：HBuilderX 原生目录结构，支持微信小程序为主、H5 为辅
- **uView UI 2.x**：`uview-ui`，通过 `pages.json` 的 `easycom` 自动注册 `u-*` 组件
- **加解密**：`js-sha256`（接口 HMAC 签名）、`js-md5`
- **接口协议**：与智朵 SaaS Go 后端 `/api/app/waimai/{action}` 对齐

## 目录结构

```
.
├── App.vue                 # 应用入口：启动时加载品牌配置、自动定位并选择门店
├── main.js                 # Vue 初始化、注册 uView、挂载 webapi 到原型
├── manifest.json           # 应用配置（appid、微信隐私接口声明等）
├── pages.json              # 页面路由与 tabBar 配置
├── common/js/
│   ├── tenant.config.js    # 环境配置（正式/测试）、按环境加载租户凭据、缓存清理
│   ├── tenant.local.example.js  # 本地凭据示例（复制为 tenant.local.js 使用）
│   ├── webapi.js           # 请求封装：签名、登录态、门店自动选择、错误码处理
│   ├── brand.js            # 品牌等后台配置与文案
│   ├── service.js          # 在线客服入口、电话客服拨号
│   ├── service-im.js       # 客服 socket 连接、消息同步与顶部预览通知
│   ├── emoji.js            # 美团表情库（本地图片）与文本表情节点
│   ├── upload.js           # 图片/视频/语音上传 COS
│   ├── sku.js              # 规格名补全、规格展示工具
│   └── uQRCode.js          # 二维码工具
├── common/fonts/
│   └── zhiduo-icon.scss    # 内嵌 zhiduo-iconfont（来源 iOS 项目图标字体）
├── components/             # 公共组件
│   ├── Goods.vue           # 商品双列卡片
│   ├── Norms.vue           # 规格/数量选择弹窗（单规格商品直接加购或购买）
│   ├── StoreSwitch.vue     # 门店展示与切换入口
│   ├── NavBar.vue          # 自定义导航栏
│   ├── UserAddress.vue     # 收货地址选择弹层
│   ├── Payment.vue         # 支付弹层
│   ├── RefundPopup.vue     # 退款原因弹层
│   ├── Goodslike.vue       # "您或许会喜欢" 标题组件
│   └── pick-regions/       # 省市区选择
├── pages/
│   ├── index.vue           # 首页（tabBar）：轮播、导航、商品列表
│   ├── product/type.vue    # 分类（tabBar）
│   ├── product/index.vue   # 商品详情：门店、配送规则、规格加购/购买、分享
│   ├── user/cart.vue       # 购物车（tabBar）
│   ├── user/index.vue      # 我的（tabBar）：资产、订单入口、工具、环境切换（仅开发）
│   ├── user/account/login.vue      # 登录
│   ├── user/order/create.vue       # 确认下单：配送/自提、地址、门店、配送费、优惠券、贺卡、发票
│   ├── user/order/index.vue        # 订单列表
│   ├── user/order/detail.vue       # 订单详情
│   ├── user/order/pay.vue          # 收银台/支付
│   ├── user/order/refund.vue       # 申请退款
│   ├── user/order/greetings.vue    # 贺卡留言
│   ├── user/order/notes.vue        # 订单备注
│   ├── user/address/edit.vue       # 地址新增/编辑（地图选点）
│   ├── user/property/*             # 余额、积分、充值、优惠券
│   ├── user/invite/index.vue       # 邀请好友（分享返现）
│   ├── user/tools/fapiao.vue       # 我的发票
│   ├── user/tools/sfinvo_set2.vue  # 发票抬头填写
│   ├── user/about/index.vue        # 关于我们
│   ├── user/service/index.vue      # 在线客服会话（文字/表情/图片/视频/长按语音/商品/订单，顶部电话客服）
│   ├── store/index.vue             # 门店列表/选择（按用户位置计算距离）
│   └── error/index.vue             # 服务不可用提示页（商户停用等）
└── static/                 # 静态图片与图标资源
```

## 快速开始

环境要求：HBuilderX、微信开发者工具、Node.js（安装依赖时使用）。

### 1. 克隆项目

```bash
git clone git@gitee.com:zhiduosaas/mp-waimai.git
cd mp-waimai
```

### 2. 安装依赖

使用 HBuilderX 打开项目后可直接运行；如使用 CLI/编辑器提示，先安装依赖：

```bash
npm install
```

### 3. 配置本地租户凭据

商户凭据来自智朵 SaaS 后台（租户申请：<https://saas.zhiduo.net.cn/>）的商户开发者设置，按环境分别配置。复制示例文件：

```bash
cp common/js/tenant.local.example.js common/js/tenant.local.js
```

编辑 `common/js/tenant.local.js`（已被 `.gitignore` 忽略，**请勿提交**）：

```js
export default {
	prod: {
		mchId: 0,
		appKey: '...',
		appSecret: '...'
	},
	test: {
		mchId: 0,
		appKey: '...',
		appSecret: '...'
	}
}
```

也兼容旧写法（扁平字段同时用于两个环境）。正式与测试环境商户不同，凭据不可混用，否则接口会返回 `6001 商户未开通或已停用`。

### 4. 配置小程序

- `manifest.json` 中 `mp-weixin.appid` 为当前小程序 AppID。
- 小程序需在微信公众平台配置 request 合法域名与 socket 合法域名：
  - `https://saas.zhiduo.net.cn` / `wss://saas.zhiduo.net.cn`（正式环境，必须配置）
  - `https://dev-saas.zhiduo.net.cn` / `wss://dev-saas.zhiduo.net.cn`（测试环境，仅开发/测试时需要，正式发布可不配置）
- 小程序需在隐私保护指引中声明位置信息。
- `manifest.json` 已声明 `requiredPrivateInfos: ["getLocation", "chooseLocation"]` 与 `scope.userLocation` 授权说明，分别用于自动定位选门店和地图选点。

### 5. 运行与发行

- **开发运行**：HBuilderX 运行到微信开发者工具（`NODE_ENV` 非 production）。
- **发行上传**：HBuilderX 发行 → 小程序-微信。发行构建固定使用正式环境，并隐藏所有环境切换入口。

## 环境切换

环境配置位于 `common/js/tenant.config.js`：

| 环境 | 标识 | 接口地址 |
| --- | --- | --- |
| 正式环境 | `prod` | `https://saas.zhiduo.net.cn` |
| 测试环境 | `test` | `https://dev-saas.zhiduo.net.cn` |

- 仅开发运行时可切换：入口在「我的」页底部，以及错误提示页（避免商户停用后无法切回）。
- 切换时会同步切换对应的商户凭据，并清理跨环境不共用的本地缓存（登录态、品牌、门店、分类、邀请码、订单详情缓存等）。
- 发行构建下 `getApiEnv()` 强制返回 `prod`，`setApiEnv()` 不生效，切换卡片不渲染。

## 接口约定（common/js/webapi.js）

- 所有请求路径为 `/api/app/waimai/{action}`，导出 `this.webapi.get(action, params, options)` / `post(action, data, options)`。
- **签名头**：`X-Waimai-Mch-Id`、`X-Waimai-AppKey`、`X-Waimai-Timestamp`、`X-Waimai-Nonce`、`X-Waimai-Sign`。
  签名串为 `METHOD\npath\nquery\nmchId\nappKey\ntimestamp\nnonce\nsha256(body)`，使用 `appSecret` 做 HMAC-SHA256。
- **登录态**：token 存于 `uni.token`，请求自动附带 `Authorization: Bearer <token>`；`uni.login` 标记缓存登录状态。
- **错误码**：
  - `4001`：登录失效，清除登录态；非静默模式跳转登录页（`options.silent` 可只清理不跳转）。
  - `6001`：商户未开通/已停用，统一 `reLaunch` 到 `pages/error/index`（带 2 秒防重复锁）。
- **门店维度接口**（`product/type`、`product/list`、`product/index`、`product/norms`、`order/cart`、`order/precreate`、`order/create`、`store/delivery-rule`）在未传 `store_id` 时自动取本地门店；本地没有门店时先自动定位并选择第一个门店。

## 门店与定位

- 启动时 `App.vue` 调用 `webapi.ensureStore()`：本地已有 `uni.store` 则沿用；否则 `uni.getLocation`（gcj02）取用户位置，请求 `store/list` 并默认选择列表第一个门店。
- `components/StoreSwitch.vue` 展示当前门店，点击进入 `pages/store/index` 选择；门店列表按用户当前位置（而非门店自身坐标）计算距离。
- 下单页配送费基于收货地址经纬度与门店配送规则（`store/delivery-rule` 阶梯计费、起送价）计算。

## 业务说明

- **商品列表**：双列布局，不足一行时左对齐；标题固定两行截断并保留内边距。
- **规格弹窗**：多规格展示规格/数量选择；单规格商品直接执行加入购物车或立即购买，不弹窗；`product/norms` 缺少规格时会回退 `product/index`，并兼容 `sku_id`/`id` 等规格字段。
- **加购**：`order/cart` 支持 `op`（加购）、`delete`、`num`（改数量）等动作，成功/失败均按接口返回提示；规格 ID 为空时本地拦截提示。
- **购物车**：加载后默认全选所有商品，支持编辑、改数量、批量删除与结算。
- **我的**：订单入口展示各状态数量角标（`order/counts`：待付款/待发货/配送中/已完成/售后）。
- **下单**：支持外卖配送与到店自提、送达/自提时间、优惠券自动匹配、贺卡与备注、发票抬头。
- **订单详情**：门店信息下方提供「在线客服」入口，进入 IM 后输入框上方显示待发送订单条（商品、金额、状态、订单号），点击即可发送订单卡片消息。
- **品牌与客服**：品牌名称/Logo/关于我们/客服配置均由后端 `setting/brand` 下发并本地缓存；点击客服入口直接进入智朵内置 IM（经 `/socket` WebSocket 与后台客服会话互通，不再使用 HTTP 轮询），不再弹出在线/电话客服选择，电话客服图标位于会话页顶部信息卡右侧。会话支持文字、表情、图片、视频、长按录音发送语音、商品/订单卡片；商品页进入客服时输入框上方显示「发送商品」条；气泡带左右指向箭头，页面底部工具栏图标使用内嵌的 `zhiduo-iconfont`（来源 iOS 项目图标字体）。有新回复时页面顶部弹出预览条。
- **规格名缺失**：`common/js/sku.js` 会在 `sku_name` 缺失或为图片地址时回查商品详情补全。
- **图片缩略**：商品图片统一拼接 `?imageMogr2/thumbnail/xxx` 参数压缩加载。

## 开发注意事项

- `uni.store`、`uni.brand`、`uni.categoryid` 等为本地缓存 key，切换环境会清空。
- 金额字段接口多数以元为单位返回字符串，部分配送费字段如 `fee_cent` 以分为单位，展示前需转换。
- 页面样式主要使用 `rpx` 与 `px` 混用，修改公共卡片样式时注意微信小程序与 H5 的差异。
- 发布前确认 `manifest.json` 的 appid、隐私接口声明，以及本地凭据文件未被提交（`git status` 检查）。

## 许可

本项目基于 [Apache License 2.0](./LICENSE) 开源。
