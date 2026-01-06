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

  // **Feature: packlight-gear-manager, Property 6: 清单创建时背包策略有效性**
  it('property: kit creation backpack strategy validity', async () => {
    const kitArbitrary = fc
      .record({
        name: fc.string({ minLength: 1, maxLength: 100 }),
        backpack_type: fc.constantFrom(1, 2, 3),
      })
      .filter((k) => k.name.trim().length > 0)

    await fc.assert(
      fc.asyncProperty(
        kitArbitrary,
        async (kitData) => {
          const kitStore = useKitStore()

          // 创建清单时选择背包策略
          const kit = await kitStore.createKit(kitData.name, kitData.backpack_type)

          // 验证：背包策略被正确存储
          expect(kit.backpack_type).toBe(kitData.backpack_type)

          // 验证：背包策略在有效范围内 (1, 2, 3)
          expect([1, 2, 3]).toContain(kit.backpack_type)

          // 验证：从数据库重新查询也能得到正确的背包策略
          const retrievedKit = kitStore.kits.find(k => k.id === kit.id)
          expect(retrievedKit).toBeDefined()
          expect(retrievedKit!.backpack_type).toBe(kitData.backpack_type)

          // 验证：背包策略用于后续计算（通过设置为当前清单并检查重量计算）
          kitStore.currentKit = kit
          const { useWeightStore } = await import('./useWeightStore')
          const weightStore = useWeightStore()
          
          // 即使是空清单，负重率计算也应该基于正确的背包策略
          const { BACKPACK_STRATEGIES } = await import('../types/models')
          const strategy = BACKPACK_STRATEGIES.find(s => s.id === kit.backpack_type)
          expect(strategy).toBeDefined()
          
          // 空清单的负重率应该是 0
          expect(weightStore.metrics.loadRatio).toBe(0)
          expect(weightStore.metrics.colorZone).toBe('green')

          // 清理
          await kitStore.deleteKit(kit.id)
          kitStore.currentKit = null
        }
      ),
      { numRuns: 100 }
    )
  })

  // **Feature: packlight-gear-manager, Property 7: 清单物品数量设置**
  it('property: kit item quantity setting', async () => {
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

    const quantityArbitrary = fc.integer({ min: 1, max: 99 })

    await fc.assert(
      fc.asyncProperty(
        gearArbitrary,
        kitArbitrary,
        quantityArbitrary,
        async (gearData, kitData, quantity) => {
          const gearStore = useGearStore()
          const kitStore = useKitStore()

          // 创建装备
          const gear: Gear = await gearStore.addGear(gearData)

          // 创建清单
          const kit = await kitStore.createKit(kitData.name, kitData.backpack_type)

          // 添加物品时指定数量
          await kitStore.addItemToKit(kit.id, gear.id, quantity)

          // 验证：指定的数量被正确存储
          const updatedKit = kitStore.kits.find(k => k.id === kit.id)
          expect(updatedKit).toBeDefined()
          
          const gearItem = updatedKit!.items.find(item => item.gear_id === gear.id)
          expect(gearItem).toBeDefined()
          expect(gearItem!.quantity).toBe(quantity)

          // 验证：数量用于重量计算
          kitStore.currentKit = kit
          const { useWeightStore } = await import('./useWeightStore')
          const weightStore = useWeightStore()
          
          const expectedWeightKg = (gear.weight_g * quantity) / 1000
          expect(weightStore.metrics.totalWeight).toBeCloseTo(expectedWeightKg, 3)

          // 清理
          await kitStore.deleteKit(kit.id)
          await gearStore.deleteGear(gear.id)
          kitStore.currentKit = null
        }
      ),
      { numRuns: 100 }
    )
  })

  // **Feature: packlight-gear-manager, Property 9: 清单物品移除后重量更新**
  it('property: kit item removal weight update', async () => {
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
      { minLength: 2, maxLength: 5 } // 至少2个物品，这样移除一个后还有其他物品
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
          for (const itemData of itemsData) {
            const gear = await gearStore.addGear(itemData.gear)
            createdGears.push(gear)
            await kitStore.addItemToKit(kit.id, gear.id, itemData.quantity)
          }

          // 记录移除前的重量
          const weightBeforeRemoval = weightStore.metrics.totalWeight

          // 选择要移除的物品（第一个）
          const gearToRemove = createdGears[0]
          const itemToRemove = itemsData[0]
          const removedWeightContribution = (gearToRemove.weight_g * itemToRemove.quantity) / 1000

          // 移除物品
          await kitStore.removeItemFromKit(kit.id, gearToRemove.id)

          // 验证：清单中不再包含该物品
          const updatedKit = kitStore.kits.find(k => k.id === kit.id)
          expect(updatedKit).toBeDefined()
          
          const removedItem = updatedKit!.items.find(item => item.gear_id === gearToRemove.id)
          expect(removedItem).toBeUndefined()

          // 验证：总重量减少了该物品的重量贡献
          const weightAfterRemoval = weightStore.metrics.totalWeight
          const expectedWeightAfterRemoval = weightBeforeRemoval - removedWeightContribution
          expect(weightAfterRemoval).toBeCloseTo(expectedWeightAfterRemoval, 3)

          // 验证：重量减少量等于移除物品的重量贡献
          const actualWeightReduction = weightBeforeRemoval - weightAfterRemoval
          expect(actualWeightReduction).toBeCloseTo(removedWeightContribution, 3)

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

  // **Feature: packlight-gear-manager, Property 10: 清单内创建装备双向添加**
  it('property: gear creation in kit bidirectional addition', async () => {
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

    await fc.assert(
      fc.asyncProperty(
        gearArbitrary,
        kitArbitrary,
        async (gearData, kitData) => {
          const gearStore = useGearStore()
          const kitStore = useKitStore()

          // 创建清单
          const kit = await kitStore.createKit(kitData.name, kitData.backpack_type)

          // 记录创建前的装备库大小
          const gearCountBefore = gearStore.gears.length

          // 在清单中创建新装备（模拟用户在清单编辑器中创建装备的场景）
          const newGear = await gearStore.addGear(gearData)
          
          // 将新创建的装备添加到清单
          await kitStore.addItemToKit(kit.id, newGear.id, 1)

          // 验证：装备出现在装备库中
          const gearInWarehouse = gearStore.gears.find(g => g.id === newGear.id)
          expect(gearInWarehouse).toBeDefined()
          expect(gearInWarehouse!.name).toBe(gearData.name)
          expect(gearInWarehouse!.weight_g).toBe(gearData.weight_g)

          // 验证：装备库大小增加了1
          expect(gearStore.gears.length).toBe(gearCountBefore + 1)

          // 验证：装备出现在清单的物品列表中
          const updatedKit = kitStore.kits.find(k => k.id === kit.id)
          expect(updatedKit).toBeDefined()
          
          const gearInKit = updatedKit!.items.find(item => item.gear_id === newGear.id)
          expect(gearInKit).toBeDefined()
          expect(gearInKit!.quantity).toBe(1)
          expect(gearInKit!.is_packed).toBe(false)

          // 验证：双向添加的一致性 - 装备库和清单中的装备ID相同
          expect(gearInWarehouse!.id).toBe(gearInKit!.gear_id)

          // 验证：从装备库删除装备时，清单中也会被移除（级联删除）
          await gearStore.deleteGear(newGear.id)
          
          const kitAfterDeletion = kitStore.kits.find(k => k.id === kit.id)
          const gearInKitAfterDeletion = kitAfterDeletion!.items.find(item => item.gear_id === newGear.id)
          expect(gearInKitAfterDeletion).toBeUndefined()

          // 清理
          await kitStore.deleteKit(kit.id)
        }
      ),
      { numRuns: 100 }
    )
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