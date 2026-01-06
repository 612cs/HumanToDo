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

  // **Feature: packlight-gear-manager, Property 23: 使用次数递增**
  it('property: usage count increment', async () => {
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
        usage_count: fc.integer({ min: 0, max: 100 }),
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
        const kitStore = useKitStore()

        // 创建装备
        const gear = await gearStore.addGear(gearData)
        const initialUsageCount = gear.usage_count

        // 创建清单并添加装备
        const kit = await kitStore.createKit('Test Kit', 1)
        await kitStore.addItemToKit(kit.id, gear.id, 1)

        // 标记为已打包（应该增加使用次数）
        await kitStore.toggleItemPacked(kit.id, gear.id)

        // 重新获取装备以验证使用次数
        await gearStore.loadGears()
        const updatedGear = gearStore.gears.find((g) => g.id === gear.id)

        // 验证：使用次数应该增加 1
        expect(updatedGear).toBeDefined()
        expect(updatedGear!.usage_count).toBe(initialUsageCount + 1)

        // 清理
        await kitStore.deleteKit(kit.id)
        await gearStore.deleteGear(gear.id)
      }),
      { numRuns: 100 }
    )
  })

  // **Feature: packlight-gear-manager, Property 24: 保养提醒触发**
  it('property: maintenance reminder trigger', async () => {
    // 装备生成器 - 确保有保养阈值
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
        usage_count: fc.integer({ min: 0, max: 50 }),
        maintenance_threshold: fc.integer({ min: 1, max: 100 }),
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

        // 测试：当使用次数小于阈值时，不应该需要保养
        if (gear.usage_count < gear.maintenance_threshold!) {
          expect(gearStore.needsMaintenance(gear)).toBe(false)
        }

        // 测试：当使用次数达到或超过阈值时，应该需要保养
        if (gear.usage_count >= gear.maintenance_threshold!) {
          expect(gearStore.needsMaintenance(gear)).toBe(true)
        }

        // 测试：将使用次数设置为阈值，应该触发保养提醒
        await gearStore.updateGear(gear.id, { 
          usage_count: gear.maintenance_threshold! 
        })
        
        // 重新获取装备
        await gearStore.loadGears()
        const updatedGear = gearStore.gears.find((g) => g.id === gear.id)
        expect(updatedGear).toBeDefined()
        expect(gearStore.needsMaintenance(updatedGear!)).toBe(true)

        // 测试：将使用次数设置为阈值-1，不应该触发保养提醒
        await gearStore.updateGear(gear.id, { 
          usage_count: gear.maintenance_threshold! - 1 
        })
        
        // 重新获取装备
        await gearStore.loadGears()
        const updatedGear2 = gearStore.gears.find((g) => g.id === gear.id)
        expect(updatedGear2).toBeDefined()
        expect(gearStore.needsMaintenance(updatedGear2!)).toBe(false)

        // 清理
        await gearStore.deleteGear(gear.id)
      }),
      { numRuns: 100 }
    )
  })

  // **Feature: packlight-gear-manager, Property 25: 保养操作重置**
  it('property: maintenance operation reset', async () => {
    // 装备生成器 - 确保有使用次数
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
        usage_count: fc.integer({ min: 1, max: 100 }), // 确保有使用次数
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
        const initialUsageCount = gear.usage_count
        const beforeMaintenanceTime = Date.now()

        // 验证：初始状态有使用次数
        expect(initialUsageCount).toBeGreaterThan(0)

        // 执行保养操作
        await gearStore.performMaintenance(gear.id)

        // 重新获取装备
        await gearStore.loadGears()
        const maintainedGear = gearStore.gears.find((g) => g.id === gear.id)

        // 验证：保养后使用次数应该重置为 0
        expect(maintainedGear).toBeDefined()
        expect(maintainedGear!.usage_count).toBe(0)

        // 验证：保养日期应该更新为当前时间（允许一定误差）
        expect(maintainedGear!.last_maintenance_date).toBeDefined()
        expect(maintainedGear!.last_maintenance_date).toBeGreaterThanOrEqual(beforeMaintenanceTime)
        expect(maintainedGear!.last_maintenance_date).toBeLessThanOrEqual(Date.now())

        // 清理
        await gearStore.deleteGear(gear.id)
      }),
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
