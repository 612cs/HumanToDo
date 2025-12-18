import { describe, it, expect, beforeEach } from 'vitest'
import * as fc from 'fast-check'
import { createPinia, setActivePinia } from 'pinia'
import { useKitStore } from './useKitStore'
import { useGearStore } from './useGearStore'
import { db } from '../db/database'
import type { Gear } from '../types/models'

describe('useKitStore', () => {
  beforeEach(async () => {
    // 设置 Pinia
    setActivePinia(createPinia())
    
    // 清空数据库
    await db.gear.clear()
    await db.kits.clear()
  })

  // **Feature: packlight-gear-manager, Property 8: 清单物品去重累加**
  it('property: kit item deduplication and accumulation', async () => {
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

    // 数量数组生成器 - 生成多个添加操作的数量
    const quantitiesArbitrary = fc.array(fc.integer({ min: 1, max: 10 }), {
      minLength: 2,
      maxLength: 5,
    })

    await fc.assert(
      fc.asyncProperty(
        gearArbitrary,
        kitArbitrary,
        quantitiesArbitrary,
        async (gearData, kitData, quantities) => {
          const gearStore = useGearStore()
          const kitStore = useKitStore()

          // 创建装备
          const gear: Gear = await gearStore.addGear(gearData)

          // 创建清单
          const kit = await kitStore.createKit(kitData.name, kitData.backpack_type)

          // 多次添加同一装备，每次添加不同数量
          for (const quantity of quantities) {
            await kitStore.addItemToKit(kit.id, gear.id, quantity)
          }

          // 验证：清单中只有一个该装备的条目
          const updatedKit = kitStore.kits.find(k => k.id === kit.id)
          expect(updatedKit).toBeDefined()
          
          const gearItems = updatedKit!.items.filter(item => item.gear_id === gear.id)
          expect(gearItems.length).toBe(1)

          // 验证：数量是所有添加操作的累加
          const expectedTotalQuantity = quantities.reduce((sum, qty) => sum + qty, 0)
          expect(gearItems[0].quantity).toBe(expectedTotalQuantity)

          // 验证：初始打包状态为 false
          expect(gearItems[0].is_packed).toBe(false)

          // 清理
          await kitStore.deleteKit(kit.id)
          await gearStore.deleteGear(gear.id)
        }
      ),
      { numRuns: 100 }
    )
  })

  // **Feature: packlight-gear-manager, Property 11: 总重量计算正确性**
  it('property: total weight calculation correctness', async () => {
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

    const kitArbitrary = fc
      .record({
        name: fc.string({ minLength: 1, maxLength: 100 }),
        backpack_type: fc.constantFrom(1, 2, 3),
      })
      .filter((k) => k.name.trim().length > 0)

    const itemsArbitrary = fc.array(
      fc.record({
        gear: gearArbitrary,
        quantity: fc.integer({ min: 1, max: 10 }),
      }),
      { minLength: 1, maxLength: 10 }
    )

    await fc.assert(
      fc.asyncProperty(
        kitArbitrary,
        itemsArbitrary,
        async (kitData, itemsData) => {
          const gearStore = useGearStore()
          const kitStore = useKitStore()
          const { useWeightStore } = await import('./useWeightStore')
          const weightStore = useWeightStore()

          // 创建清单
          const kit = await kitStore.createKit(kitData.name, kitData.backpack_type)
          kitStore.currentKit = kit

          // 创建装备并添加到清单
          const createdGears: Gear[] = []
          let expectedTotalWeightG = 0

          for (const itemData of itemsData) {
            const gear = await gearStore.addGear(itemData.gear)
            createdGears.push(gear)
            await kitStore.addItemToKit(kit.id, gear.id, itemData.quantity)
            expectedTotalWeightG += gear.weight_g * itemData.quantity
          }

          // 验证总重量计算正确性
          const expectedTotalWeightKg = expectedTotalWeightG / 1000
          expect(weightStore.metrics.totalWeight).toBeCloseTo(expectedTotalWeightKg, 3)

          // 清理
          for (const gear of createdGears) {
            await gearStore.deleteGear(gear.id)
          }
          await kitStore.deleteKit(kit.id)
          kitStore.currentKit = null
        }
      ),
      { numRuns: 100 }
    )
  })

  // **Feature: packlight-gear-manager, Property 12: 基础重量排除规则**
  it('property: base weight exclusion rules', async () => {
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

    const kitArbitrary = fc
      .record({
        name: fc.string({ minLength: 1, maxLength: 100 }),
        backpack_type: fc.constantFrom(1, 2, 3),
      })
      .filter((k) => k.name.trim().length > 0)

    const itemsArbitrary = fc.array(
      fc.record({
        gear: gearArbitrary,
        quantity: fc.integer({ min: 1, max: 10 }),
      }),
      { minLength: 1, maxLength: 10 }
    )

    await fc.assert(
      fc.asyncProperty(
        kitArbitrary,
        itemsArbitrary,
        async (kitData, itemsData) => {
          const gearStore = useGearStore()
          const kitStore = useKitStore()
          const { useWeightStore } = await import('./useWeightStore')
          const weightStore = useWeightStore()

          // 创建清单
          const kit = await kitStore.createKit(kitData.name, kitData.backpack_type)
          kitStore.currentKit = kit

          // 创建装备并添加到清单
          const createdGears: Gear[] = []
          let expectedBaseWeightG = 0
          let expectedTotalWeightG = 0

          for (const itemData of itemsData) {
            const gear = await gearStore.addGear(itemData.gear)
            createdGears.push(gear)
            await kitStore.addItemToKit(kit.id, gear.id, itemData.quantity)
            
            const itemWeightG = gear.weight_g * itemData.quantity
            expectedTotalWeightG += itemWeightG
            
            // 基础重量：排除消耗品和穿戴品
            if (!gear.is_consumable && !gear.is_worn) {
              expectedBaseWeightG += itemWeightG
            }
          }

          // 验证基础重量计算正确性
          const expectedBaseWeightKg = expectedBaseWeightG / 1000
          const expectedTotalWeightKg = expectedTotalWeightG / 1000
          
          expect(weightStore.metrics.baseWeight).toBeCloseTo(expectedBaseWeightKg, 3)
          expect(weightStore.metrics.totalWeight).toBeCloseTo(expectedTotalWeightKg, 3)
          
          // 验证基础重量 <= 总重量
          expect(weightStore.metrics.baseWeight).toBeLessThanOrEqual(weightStore.metrics.totalWeight)

          // 清理
          for (const gear of createdGears) {
            await gearStore.deleteGear(gear.id)
          }
          await kitStore.deleteKit(kit.id)
          kitStore.currentKit = null
        }
      ),
      { numRuns: 100 }
    )
  })
})