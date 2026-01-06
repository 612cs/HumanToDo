import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { 
  isMobile, 
  isIOS, 
  isAndroid, 
  isWeChat, 
  isTouchDevice,
  supportsIndexedDB,
  getViewportSize,
  isSmallScreen,
  checkWeChatCompatibility
} from './mobile'

// Mock navigator and window
const mockNavigator = (userAgent: string) => {
  Object.defineProperty(window, 'navigator', {
    value: {
      userAgent,
      maxTouchPoints: 0
    },
    writable: true
  })
}

const mockWindow = (width: number, height: number) => {
  Object.defineProperty(window, 'innerWidth', {
    value: width,
    writable: true
  })
  Object.defineProperty(window, 'innerHeight', {
    value: height,
    writable: true
  })
}

describe('Mobile Detection Utils', () => {
  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks()
  })

  describe('Device Detection', () => {
    it('should detect mobile devices', () => {
      mockNavigator('Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)')
      expect(isMobile()).toBe(true)

      mockNavigator('Mozilla/5.0 (Android 10; Mobile; rv:81.0)')
      expect(isMobile()).toBe(true)

      mockNavigator('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')
      expect(isMobile()).toBe(false)
    })

    it('should detect iOS devices', () => {
      mockNavigator('Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)')
      expect(isIOS()).toBe(true)

      mockNavigator('Mozilla/5.0 (iPad; CPU OS 14_0 like Mac OS X)')
      expect(isIOS()).toBe(true)

      mockNavigator('Mozilla/5.0 (Android 10; Mobile; rv:81.0)')
      expect(isIOS()).toBe(false)
    })

    it('should detect Android devices', () => {
      mockNavigator('Mozilla/5.0 (Android 10; Mobile; rv:81.0)')
      expect(isAndroid()).toBe(true)

      mockNavigator('Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)')
      expect(isAndroid()).toBe(false)
    })

    it('should detect WeChat browser', () => {
      mockNavigator('Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.0')
      expect(isWeChat()).toBe(true)

      mockNavigator('Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)')
      expect(isWeChat()).toBe(false)
    })
  })

  describe('Feature Detection', () => {
    it('should detect touch devices', () => {
      // Mock touch support
      Object.defineProperty(window, 'ontouchstart', {
        value: null,
        writable: true
      })
      expect(isTouchDevice()).toBe(true)

      // Mock no touch support
      delete (window as any).ontouchstart
      Object.defineProperty(window, 'navigator', {
        value: { maxTouchPoints: 0 },
        writable: true
      })
      expect(isTouchDevice()).toBe(false)
    })

    it('should detect IndexedDB support', () => {
      // Mock IndexedDB support
      Object.defineProperty(window, 'indexedDB', {
        value: {},
        writable: true
      })
      expect(supportsIndexedDB()).toBe(true)

      // Mock no IndexedDB support
      delete (window as any).indexedDB
      expect(supportsIndexedDB()).toBe(false)
    })
  })

  describe('Viewport Utils', () => {
    it('should get viewport size', () => {
      mockWindow(375, 667)
      const size = getViewportSize()
      expect(size.width).toBe(375)
      expect(size.height).toBe(667)
    })

    it('should detect small screens', () => {
      mockWindow(320, 568)
      expect(isSmallScreen()).toBe(true)

      mockWindow(1024, 768)
      expect(isSmallScreen()).toBe(false)
    })
  })

  describe('WeChat Compatibility', () => {
    it('should check WeChat compatibility', () => {
      // Non-WeChat browser
      mockNavigator('Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)')
      const result1 = checkWeChatCompatibility()
      expect(result1.compatible).toBe(true)
      expect(result1.issues).toHaveLength(0)

      // WeChat browser with IndexedDB support
      mockNavigator('Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) MicroMessenger/8.0.0')
      mockWindow(375, 667)
      Object.defineProperty(window, 'indexedDB', {
        value: {},
        writable: true
      })
      const result2 = checkWeChatCompatibility()
      expect(result2.compatible).toBe(true)

      // WeChat browser without IndexedDB support
      Object.defineProperty(window, 'indexedDB', {
        value: undefined,
        writable: true
      })
      const result3 = checkWeChatCompatibility()
      expect(result3.compatible).toBe(false)
      expect(result3.issues).toContain('微信浏览器不支持本地数据存储')
    })
  })
})