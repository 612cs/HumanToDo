import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'

describe('Setup Verification', () => {
  it('should run basic test', () => {
    expect(1 + 1).toBe(2)
  })

  it('should run fast-check property test', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer(), (a, b) => {
        return a + b === b + a // 加法交换律
      }),
      { numRuns: 100 }
    )
  })
})
