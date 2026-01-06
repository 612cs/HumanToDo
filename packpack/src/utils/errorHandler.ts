// 错误处理工具类
export class DatabaseError extends Error {
  public originalError?: Error
  
  constructor(message: string, originalError?: Error) {
    super(message)
    this.name = 'DatabaseError'
    this.originalError = originalError
  }
}

export class StorageQuotaError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'StorageQuotaError'
  }
}

export class RetryableError extends Error {
  public originalError?: Error
  
  constructor(message: string, originalError?: Error) {
    super(message)
    this.name = 'RetryableError'
    this.originalError = originalError
  }
}

// 检测 IndexedDB 支持
export function checkIndexedDBSupport(): boolean {
  return 'indexedDB' in window && window.indexedDB !== null
}

// 检测存储配额
export async function checkStorageQuota(): Promise<{
  available: number
  used: number
  quota: number
  usagePercentage: number
}> {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    try {
      const estimate = await navigator.storage.estimate()
      const quota = estimate.quota || 0
      const usage = estimate.usage || 0
      const available = quota - usage
      const usagePercentage = quota > 0 ? (usage / quota) * 100 : 0

      return {
        available,
        used: usage,
        quota,
        usagePercentage
      }
    } catch (error) {
      console.warn('无法获取存储配额信息:', error)
      return {
        available: 0,
        used: 0,
        quota: 0,
        usagePercentage: 0
      }
    }
  }

  // 不支持存储配额 API
  return {
    available: 0,
    used: 0,
    quota: 0,
    usagePercentage: 0
  }
}

// 重试机制包装器
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 1,
  operationName: string = '操作'
): Promise<T> {
  let lastError: Error

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error as Error
      
      // 记录重试日志
      if (attempt < maxRetries) {
        console.warn(`${operationName}失败，尝试重试 (${attempt + 1}/${maxRetries}):`, error)
      } else {
        console.error(`${operationName}重试失败:`, error)
      }

      // 检查是否是存储配额错误
      if (isQuotaExceededError(error as Error)) {
        throw new StorageQuotaError('存储空间不足，请清理浏览器数据或删除不需要的装备')
      }

      // 如果是最后一次尝试，抛出错误
      if (attempt === maxRetries) {
        throw new RetryableError(`${operationName}失败，已重试 ${maxRetries} 次`, lastError)
      }

      // 等待一小段时间再重试
      await new Promise(resolve => setTimeout(resolve, 100))
    }
  }

  throw lastError!
}

// 检查是否是存储配额超限错误
export function isQuotaExceededError(error: Error): boolean {
  return (
    error.name === 'QuotaExceededError' ||
    error.message.includes('quota') ||
    error.message.includes('storage')
  )
}

// 检查是否是网络相关错误
export function isNetworkError(error: Error): boolean {
  return (
    error.name === 'NetworkError' ||
    error.message.includes('network') ||
    error.message.includes('offline')
  )
}

// 检查是否是事务错误
export function isTransactionError(error: Error): boolean {
  return (
    error.name === 'TransactionInactiveError' ||
    error.name === 'InvalidStateError' ||
    error.message.includes('transaction')
  )
}

// 友好的错误消息映射
export function getFriendlyErrorMessage(error: Error): string {
  if (isQuotaExceededError(error)) {
    return '存储空间不足，请清理浏览器数据或删除不需要的装备'
  }

  if (isNetworkError(error)) {
    return '网络连接异常，请检查网络后重试'
  }

  if (isTransactionError(error)) {
    return '数据库操作冲突，请稍后重试'
  }

  if (error.name === 'ValidationError') {
    return error.message
  }

  if (error.name === 'DatabaseError') {
    return error.message
  }

  // 默认错误消息
  return '操作失败，请重试'
}

// 全局错误事件发射器
export function emitGlobalError(message: string, error?: Error) {
  console.error('Global error:', message, error)
  
  // 发射自定义事件
  const event = new CustomEvent('app-error', {
    detail: { message, error }
  })
  window.dispatchEvent(event)
}