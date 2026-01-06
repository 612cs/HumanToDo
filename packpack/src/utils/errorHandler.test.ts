import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as fc from 'fast-check'
import { 
  withRetry, 
  checkIndexedDBSupport, 
  checkStorageQuota,
  isQuotaExceededError,
  isNetworkError,
  isTransactionError,
  getFriendlyErrorMessage,
  DatabaseError,
  StorageQuotaError,
  RetryableError
} from './errorHandler'

describe('Error Handler Utils', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // **Feature: packlight-gear-manager, Property 17: 写入失败重试机制**
  it('property: write failure retry mechanism', async () => {
    // 操作结果生成器
    const operationResultArbitrary = fc.record({
      shouldFailFirst: fc.boolean(),
      shouldFailSecond: fc.boolean(),
      result: fc.string({ minLength: 1, maxLength: 100 })
    })

    await fc.assert(
      fc.asyncProperty(operationResultArbitrary, async (testCase) => {
        let attemptCount = 0
        
        const mockOperation = vi.fn(async () => {
          attemptCount++
          
          if (attemptCount === 1 && testCase.shouldFailFirst) {
            throw new Error('First attempt failed')
          }
          
          if (attemptCount === 2 && testCase.shouldFailSecond) {
            throw new Error('Second attempt failed')
          }
          
          return testCase.result
        })

        try {
          const result = await withRetry(mockOperation, 1, '测试操作')
          
          // 如果成功，验证结果正确
          expect(result).toBe(testCase.result)
          
          // 验证重试逻辑
          if (testCase.shouldFailFirst && !testCase.shouldFailSecond) {
            // 第一次失败，第二次成功 - 应该调用 2 次
            expect(mockOperation).toHaveBeenCalledTimes(2)
          } else if (!testCase.shouldFailFirst) {
            // 第一次就成功 - 应该只调用 1 次
            expect(mockOperation).toHaveBeenCalledTimes(1)
          }
        } catch (error) {
          // 如果失败，验证是在预期的情况下
          expect(testCase.shouldFailFirst && testCase.shouldFailSecond).toBe(true)
          expect(error).toBeInstanceOf(RetryableError)
          expect(mockOperation).toHaveBeenCalledTimes(2) // 应该重试一次
        }
      }),
      { numRuns: 20 } // 减少运行次数以避免超时
    )
  })

  // **Feature: packlight-gear-manager, Property 22: 数据库错误处理**
  it('property: database error handling', async () => {
    // 错误类型生成器
    const errorTypeArbitrary = fc.constantFrom(
      'QuotaExceededError',
      'NetworkError', 
      'TransactionInactiveError',
      'ValidationError',
      'DatabaseError',
      'UnknownError'
    )

    const errorMessageArbitrary = fc.string({ minLength: 1, maxLength: 200 })

    await fc.assert(
      fc.property(
        errorTypeArbitrary,
        errorMessageArbitrary,
        (errorType, errorMessage) => {
          // 创建不同类型的错误
          const error = new Error(errorMessage)
          error.name = errorType

          // 测试错误分类函数
          if (errorType === 'QuotaExceededError' || errorMessage.includes('quota')) {
            expect(isQuotaExceededError(error)).toBe(true)
          } else {
            expect(isQuotaExceededError(error)).toBe(false)
          }

          if (errorType === 'NetworkError' || errorMessage.includes('network')) {
            expect(isNetworkError(error)).toBe(true)
          } else {
            expect(isNetworkError(error)).toBe(false)
          }

          if (errorType === 'TransactionInactiveError' || errorMessage.includes('transaction')) {
            expect(isTransactionError(error)).toBe(true)
          } else {
            expect(isTransactionError(error)).toBe(false)
          }

          // 测试友好错误消息生成
          const friendlyMessage = getFriendlyErrorMessage(error)
          
          // 友好消息应该是非空字符串
          expect(typeof friendlyMessage).toBe('string')
          expect(friendlyMessage.length).toBeGreaterThan(0)
          
          // 根据错误类型验证友好消息
          if (isQuotaExceededError(error)) {
            expect(friendlyMessage).toContain('存储空间')
          } else if (isNetworkError(error)) {
            expect(friendlyMessage).toContain('网络')
          } else if (isTransactionError(error)) {
            expect(friendlyMessage).toContain('数据库操作')
          } else if (errorType === 'ValidationError') {
            expect(friendlyMessage).toBe(errorMessage)
          } else if (errorType === 'DatabaseError') {
            expect(friendlyMessage).toBe(errorMessage)
          } else {
            expect(friendlyMessage).toBe('操作失败，请重试')
          }
        }
      ),
      { numRuns: 100 }
    )
  })

  it('should detect IndexedDB support', () => {
    // 测试 IndexedDB 支持检测
    const hasSupport = checkIndexedDBSupport()
    expect(typeof hasSupport).toBe('boolean')
  })

  it('should check storage quota', async () => {
    // 测试存储配额检查
    const quota = await checkStorageQuota()
    
    expect(typeof quota.available).toBe('number')
    expect(typeof quota.used).toBe('number')
    expect(typeof quota.quota).toBe('number')
    expect(typeof quota.usagePercentage).toBe('number')
    
    expect(quota.available).toBeGreaterThanOrEqual(0)
    expect(quota.used).toBeGreaterThanOrEqual(0)
    expect(quota.quota).toBeGreaterThanOrEqual(0)
    expect(quota.usagePercentage).toBeGreaterThanOrEqual(0)
    expect(quota.usagePercentage).toBeLessThanOrEqual(100)
  })

  it('should create proper error instances', () => {
    const dbError = new DatabaseError('Database failed')
    expect(dbError).toBeInstanceOf(DatabaseError)
    expect(dbError.name).toBe('DatabaseError')
    expect(dbError.message).toBe('Database failed')

    const quotaError = new StorageQuotaError('Quota exceeded')
    expect(quotaError).toBeInstanceOf(StorageQuotaError)
    expect(quotaError.name).toBe('StorageQuotaError')
    expect(quotaError.message).toBe('Quota exceeded')

    const retryError = new RetryableError('Retry failed')
    expect(retryError).toBeInstanceOf(RetryableError)
    expect(retryError.name).toBe('RetryableError')
    expect(retryError.message).toBe('Retry failed')
  })
})