/**
 * 移动端检测和兼容性工具
 */

// 检测是否为移动设备
export const isMobile = (): boolean => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
}

// 检测是否为 iOS 设备
export const isIOS = (): boolean => {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
}

// 检测是否为 Android 设备
export const isAndroid = (): boolean => {
  return /Android/.test(navigator.userAgent)
}

// 检测是否为微信内置浏览器
export const isWeChat = (): boolean => {
  return /MicroMessenger/i.test(navigator.userAgent)
}

// 检测是否为支付宝内置浏览器
export const isAlipay = (): boolean => {
  return /AlipayClient/i.test(navigator.userAgent)
}

// 检测是否支持 touch 事件
export const isTouchDevice = (): boolean => {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0
}

// 检测是否支持 IndexedDB
export const supportsIndexedDB = (): boolean => {
  return 'indexedDB' in window && window.indexedDB !== undefined
}

// 检测是否支持 Service Worker
export const supportsServiceWorker = (): boolean => {
  return 'serviceWorker' in navigator
}

// 获取视口尺寸
export const getViewportSize = () => {
  return {
    width: Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0),
    height: Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0)
  }
}

// 检测是否为小屏设备（宽度小于 768px）
export const isSmallScreen = (): boolean => {
  return getViewportSize().width < 768
}

// 防止双击缩放
export const preventDoubleClickZoom = () => {
  let lastTouchEnd = 0
  document.addEventListener('touchend', (event) => {
    const now = new Date().getTime()
    if (now - lastTouchEnd <= 300) {
      event.preventDefault()
    }
    lastTouchEnd = now
  }, false)
}

// 设置视口高度 CSS 变量（解决移动端 100vh 问题）
export const setViewportHeight = () => {
  const vh = window.innerHeight * 0.01
  document.documentElement.style.setProperty('--vh', `${vh}px`)
}

// 监听视口变化
export const watchViewportChanges = (callback?: () => void) => {
  const handleResize = () => {
    setViewportHeight()
    callback?.()
  }
  
  window.addEventListener('resize', handleResize)
  window.addEventListener('orientationchange', handleResize)
  
  // 初始设置
  setViewportHeight()
  
  // 返回清理函数
  return () => {
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('orientationchange', handleResize)
  }
}

// 微信浏览器兼容性检查
export const checkWeChatCompatibility = () => {
  if (!isWeChat()) return { compatible: true, issues: [] }
  
  const issues: string[] = []
  
  // 检查 IndexedDB 支持
  if (!supportsIndexedDB()) {
    issues.push('微信浏览器不支持本地数据存储')
  }
  
  // 检查视口支持
  const viewport = getViewportSize()
  if (viewport.width < 320) {
    issues.push('屏幕宽度过小，可能影响使用体验')
  }
  
  return {
    compatible: issues.length === 0,
    issues
  }
}

// 获取安全区域信息
export const getSafeAreaInsets = () => {
  const style = getComputedStyle(document.documentElement)
  
  return {
    top: parseInt(style.getPropertyValue('--safe-area-inset-top') || '0'),
    right: parseInt(style.getPropertyValue('--safe-area-inset-right') || '0'),
    bottom: parseInt(style.getPropertyValue('--safe-area-inset-bottom') || '0'),
    left: parseInt(style.getPropertyValue('--safe-area-inset-left') || '0')
  }
}

// 优化滚动性能
export const optimizeScrolling = () => {
  // 为所有滚动容器添加 -webkit-overflow-scrolling: touch
  const scrollContainers = document.querySelectorAll('[data-scroll]')
  scrollContainers.forEach(container => {
    const element = container as HTMLElement
    // 使用 setProperty 来设置 webkit 属性
    element.style.setProperty('-webkit-overflow-scrolling', 'touch')
  })
}

// 移动端初始化
export const initMobile = () => {
  if (!isMobile()) return
  
  // 防止双击缩放
  preventDoubleClickZoom()
  
  // 设置视口高度
  const cleanup = watchViewportChanges()
  
  // 优化滚动
  optimizeScrolling()
  
  // 检查微信兼容性
  const wechatCheck = checkWeChatCompatibility()
  if (!wechatCheck.compatible) {
    console.warn('微信浏览器兼容性问题:', wechatCheck.issues)
  }
  
  return cleanup
}