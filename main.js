import App from './App'

// #ifndef VUE3
import Vue from 'vue'
import uView from 'uview-ui'
Vue.use(uView)
// #ifdef H5
const uViewContext = require.context('uview-ui/components', true, /\.vue$/)
uViewContext.keys().forEach((key) => {
	const component = uViewContext(key).default || uViewContext(key)
	const name = key.split('/')[1]
	if (name) {
		Vue.component(name, component)
	}
})
// #endif
import './uni.promisify.adaptor'
import webapi from './common/js/webapi.js';
import ServiceNotify from './components/ServiceNotify.vue'
Vue.component('service-notify', ServiceNotify)
Vue.config.productionTip = false
Vue.prototype.webapi		= webapi;
App.mpType = 'app'
const app = new Vue({
  ...App
})
app.$mount()
// #endif

// #ifdef VUE3
import { createSSRApp } from 'vue'
export function createApp() {
  const app = createSSRApp(App)
  app.component('service-notify', ServiceNotify)
  return {
    app
  }
}
// #endif