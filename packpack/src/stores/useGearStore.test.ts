import { describe, it, expect, beforeEach } from 'vitest'
import * as fc from 'fast-check'
import { createPinia, setActivePinia } from 'pinia'
import { useGearStore } from './useGearStore'
import { useKitStore } from './useKitStore'
import { db } from '../db/database'

describe('useGearStore', () => {
  beforeEach(async () => {
    // 创建新的 Pinia 实例
    setActivePinia(createPinia())
    // 清空数据库
    await db.gear.clear()
    await db.kits.clear()
  })

  // **Feature: packlight-gear-manager, Property 4: 装备删除级联一致性**
  it('property: gear deletion cascade consistency', async () => {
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

    // 清单生成器
    const kitArbitrary = fc
      .record({
        name: fc.string({ minLength: 1, maxLength: 100 }),
        backpack_type: fc.constantFrom(1, 2, 3),
      })
      .filter((k) => k.name.trim().length > 0)

    await fc.assert(
      fc.asyncProperty(
        gearArbitrary,
        fc.array(kitArbitrary, { minLength: 1, maxLength: 5 }),
        async (gearData, kitsData) => {
          const gearStore = useGearStore()
          const kitStore = useKitStore()

          // 创建装备
          const gear = await gearStore.addGear(gearData)

          // 创建多个清单，每个清单都包含这个装备
          const kitIds: string[] = []
          for (const kitData of kitsData) {
            const kit = await kitStore.createKit(
              kitData.name,
              kitData.backpack_type
            )
            await kitStore.addItemToKit(kit.id, gear.id, 1)
            kitIds.push(kit.id)
          }

          // 验证：装备在装备库中
          expect(gearStore.gears.find((g) => g.id === gear.id)).toBeDefined()

          // 验证：所有清单都包含这个装备
          for (const kitId of kitIds) {
            const kit = kitStore.kits.find((k) => k.id === kitId)
            expect(kit).toBeDefined()
            expect(kit?.items.some((item) => item.gear_id === gear.id)).toBe(
              true
            )
          }

          // 删除装备（应该触发级联删除）
          await gearStore.deleteGear(gear.id)

          // 验证：装备已从装备库中删除
          expect(gearStore.gears.find((g) => g.id === gear.id)).toBeUndefined()

          // 验证：所有清单中都不再包含这个装备
          for (const kitId of kitIds) {
            const kit = kitStore.kits.find((k) => k.id === kitId)
            expect(kit).toBeDefined()
            expect(kit?.items.some((item) => item.gear_id === gear.id)).toBe(
              false
            )
          }

          // 清理
          for (const kitId of kitIds) {
            await kitStore.deleteKit(kitId)
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})

  // **Feature: packlight-gear-manager, Property 2: 装备类型分类正确性**
  it('property: gear type classification correctness', async () => {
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

    await fc.assert(
      fc.asyncProperty(gearArbitrary, async (gearData) => {
        const gearStore = useGearStore()

        // 创建装备
        const gear = await gearStore.addGear(gearData)

        // 验证：装备类型分类正确性
        if (gear.is_consumable) {
          // 如果设置为消耗品，应该被分类为消耗品
          expect(gear.is_consumable).toBe(true)
          expect(gear.is_worn).toBe(false)
        } else if (gear.is_worn) {
          // 如果设置为穿戴品，应该被分类为穿戴品
          expect(gear.is_worn).toBe(true)
          expect(gear.is_consumable).toBe(false)
        } else {
          // 否则应该被分类为基础装备
          expect(gear.is_consumable).toBe(false)
          expect(gear.is_worn).toBe(false)
        }

        // 清理
        await gearStore.deleteGear(gear.id)
      }),
      { numRuns: 100 }
    )
  })

  // **Feature: packlight-gear-manager, Property 5: 装备库查询完整性**
  it('property: gear warehouse query completeness', async () => {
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

    await fc.assert(
      fc.asyncProperty(
        fc.array(gearArbitrary, { minLength: 1, maxLength: 10 }),
        async (gearsData) => {
          const gearStore = useGearStore()

          // 创建多个装备
          const createdGearIds: string[] = []
          for (const gearData of gearsData) {
            const gear = await gearStore.addGear(gearData)
            createdGearIds.push(gear.id)
          }

          // 重新加载装备库
          await gearStore.loadGears()

          // 验证：所有创建的装备都应该在装备库中
          for (const gearId of createdGearIds) {
            const foundGear = gearStore.gears.find((g) => g.id === gearId)
            expect(foundGear).toBeDefined()
            expect(foundGear?.id).toBe(gearId)
          }

          // 验证：装备库中至少包含所有创建的装备
          expect(gearStore.gears.length).toBeGreaterThanOrEqual(
            createdGearIds.length
          )

          // 清理
          for (const gearId of createdGearIds) {
            await gearStore.deleteGear(gearId)
          }
        }
      ),
      { numRuns: 100 }
    )
  })
