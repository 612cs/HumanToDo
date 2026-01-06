import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import { initMobile } from './utils/mobile'

const app = createApp(App)
const pinia = createPinia()

// 全局错误处理
app.config.errorHandler = (err, _instance, info) => {
  console.error('Global error:', err, info)
  
  // 显示用户友好的错误消息
  const errorMessage = err instanceof Error ? err.message : '应用遇到错误，请刷新页面'
  
  // 可以通过事件总线或其他方式通知用户
  // 这里简单地在控制台输出，实际应用中可以显示 toast 或模态框
  if (typeof window !== 'undefined') {
    // 创建自定义事件来通知应用显示错误
    const errorEvent = new CustomEvent('app-error', {
      detail: { message: errorMessage }
    })
    window.dispatchEvent(errorEvent)
  }
}

// 处理未捕获的 Promise 拒绝
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason)
  
  const errorMessage = event.reason instanceof Error 
    ? event.reason.message 
    : '应用遇到异步错误，请刷新页面'
  
  // 创建自定义事件来通知应用显示错误
  const errorEvent = new CustomEvent('app-error', {
    detail: { message: errorMessage }
  })
  window.dispatchEvent(errorEvent)
  
  // 阻止默认的控制台错误输出
  event.preventDefault()
})

app.use(pinia)

// 初始化移动端优化
initMobile()

app.mount('#app')
