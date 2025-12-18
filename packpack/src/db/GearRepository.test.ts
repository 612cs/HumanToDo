import { describe, it, expect, beforeEach } from 'vitest'
import * as fc from 'fast-check'
import { GearRepository } from './GearRepository'
import { db } from './database'
import type { Gear } from '../types/models'

describe('GearRepository', () => {
  let gearRepo: GearRepository

  beforeEach(async () => {
    gearRepo = new GearRepository()
    // 清空数据库
    await db.gear.clear()
  })

  // **Feature: packlight-gear-manager, Property 1: 装备创建往返一致性**
  it('property: gear creation round-trip consistency', async () => {
    // 装备生成器
    const gearArbitrary = fc.record({
      name: fc.string({ minLength: 1, maxLength: 50 }),
      weight_g: fc.integer({ min: 1, max: 50000 }),
      category: fc.constantFrom(
        'shelter',
        'sleep',
        'cook',
        'clothing',
        'other'
      ),
      is_consumable: fc.boolean(),
      is_worn: fc.boolean(),
      usage_count: fc.integer({ min: 0, max: 1000 }),
      maintenance_threshold: fc.option(fc.integer({ min: 1, max: 100 }), {
        nil: null,
      }),
      last_maintenance_date: fc.option(fc.integer({ min: 0 }), { nil: null }),
    })
    // 约束：不能同时为消耗品和穿戴品，名称不能只是空格
    .filter((g) => !(g.is_consumable && g.is_worn) && g.name.trim().length > 0)

    await fc.assert(
      fc.asyncProperty(gearArbitrary, async (gearData) => {
        // 创建装备
        const created = await gearRepo.create(gearData)

        // 立即查询
        const retrieved = await gearRepo.getById(created.id)

        // 验证：查询到的装备应该与创建的装备相同
        expect(retrieved).toBeDefined()
        expect(retrieved?.id).toBe(created.id)
        expect(retrieved?.name).toBe(gearData.name)
        expect(retrieved?.weight_g).toBe(gearData.weight_g)
        expect(retrieved?.category).toBe(gearData.category)
        expect(retrieved?.is_consumable).toBe(gearData.is_consumable)
        expect(retrieved?.is_worn).toBe(gearData.is_worn)
        expect(retrieved?.usage_count).toBe(gearData.usage_count)
        expect(retrieved?.maintenance_threshold).toBe(
          gearData.maintenance_threshold
        )
        expect(retrieved?.last_maintenance_date).toBe(
          gearData.last_maintenance_date
        )

        // 清理
        await gearRepo.delete(created.id)
      }),
      { numRuns: 100 }
    )
  })

  // **Feature: packlight-gear-manager, Property 3: 装备编辑持久化**
  it('property: gear edit persistence', async () => {
    // 装备生成器
    const gearArbitrary = fc
      .record({
        name: fc.string({ minLength: 1, maxLength: 50 }),
        weight_g: fc.integer({ min: 1, max: 50000 }),
        category: fc.constantFrom(
          'shelter',
          'sleep',
          'cook',
          'clothing',
          'other'
        ),
        is_consumable: fc.boolean(),
        is_worn: fc.boolean(),
        usage_count: fc.integer({ min: 0, max: 1000 }),
        maintenance_threshold: fc.option(fc.integer({ min: 1, max: 100 }), {
          nil: null,
        }),
        last_maintenance_date: fc.option(fc.integer({ min: 0 }), {
          nil: null,
        }),
      })
      .filter((g) => !(g.is_consumable && g.is_worn) && g.name.trim().length > 0)

    // 更新数据生成器
    const updateArbitrary = fc
      .record({
        name: fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }),
        weight_g: fc.option(fc.integer({ min: 1, max: 50000 }), { nil: undefined }),
        usage_count: fc.option(fc.integer({ min: 0, max: 1000 }), { nil: undefined }),
      })
      .filter((u) => {
        // 至少有一个字段被更新
        const hasUpdate = u.name !== undefined || u.weight_g !== undefined || u.usage_count !== undefined
        // 如果更新名称，名称不能只是空格
        const nameValid = u.name === undefined || u.name.trim().length > 0
        return hasUpdate && nameValid
      })

    await fc.assert(
      fc.asyncProperty(
        gearArbitrary,
        updateArbitrary,
        async (gearData, updates) => {
          // 创建装备
          const created = await gearRepo.create(gearData)

          // 更新装备
          const updateData: Partial<Gear> = {}
          if (updates.name !== undefined) updateData.name = updates.name
          if (updates.weight_g !== undefined)
            updateData.weight_g = updates.weight_g
          if (updates.usage_count !== undefined)
            updateData.usage_count = updates.usage_count

          await gearRepo.update(created.id, updateData)

          // 重新查询
          const retrieved = await gearRepo.getById(created.id)

          // 验证：更新后的值应该被持久化
          expect(retrieved).toBeDefined()
          if (updates.name !== undefined) {
            expect(retrieved?.name).toBe(updates.name)
          }
          if (updates.weight_g !== undefined) {
            expect(retrieved?.weight_g).toBe(updates.weight_g)
          }
          if (updates.usage_count !== undefined) {
            expect(retrieved?.usage_count).toBe(updates.usage_count)
          }

          // 清理
          await gearRepo.delete(created.id)
        }
      ),
      { numRuns: 100 }
    )
  })

})
