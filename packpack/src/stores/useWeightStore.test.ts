import { describe, it, expect, beforeEach } from 'vitest'
import * as fc from 'fast-check'
import { createPinia, setActivePinia } from 'pinia'
import { useWeightStore } from './useWeightStore'
import { useKitStore } from './useKitStore'
import { useGearStore } from './useGearStore'
import { db } from '../db/database'
import { BACKPACK_STRATEGIES } from '../types/models'
import type { Gear } from '../types/models'

describe('useWeightStore', () => {
  beforeEach(async () => {
    // 设置 Pinia
    setActivePinia(createPinia())
    
    // 清空数据库
    await db.gear.clear()
    await db.kits.clear()
  })

  // **Feature: packlight-gear-manager, Property 18: 背包策略变更触发负重率重算**
  it('property: backpack strategy change triggers load ratio recalculation', async () => {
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

    const itemsArbitrary = fc.array(
      fc.record({
        gear: gearArbitrary,
        quantity: fc.integer({ min: 1, max: 10 }),
      }),
      { minLength: 1, maxLength: 10 }
    )

    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
        fc.constantFrom(1, 2, 3), // 初始背包策略
        fc.constantFrom(1, 2, 3), // 变更后的背包策略
        itemsArbitrary,
        async (kitName, initialBackpackType, newBackpackType, itemsData) => {
          const gearStore = useGearStore()
          const kitStore = useKitStore()
          const weightStore = useWeightStore()

          // 创建清单
          const kit = await kitStore.createKit(kitName, initialBackpackType)
          kitStore.currentKit = kit

          // 创建装备并添加到清单
          const createdGears: Gear[] = []
          let totalWeightG = 0

          for (const itemData of itemsData) {
            const gear = await gearStore.addGear(itemData.gear)
            createdGears.push(gear)
            await kitStore.addItemToKit(kit.id, gear.id, itemData.quantity)
            totalWeightG += gear.weight_g * itemData.quantity
          }

          const totalWeightKg = totalWeightG / 1000

          // 获取初始背包策略的重量上限
          const initialStrategy = BACKPACK_STRATEGIES.find(
            (s) => s.id === initialBackpackType
          )
          const initialWeightLimit = initialStrategy?.weight_limit_kg || 15
          const initialLoadRatio = totalWeightKg / initialWeightLimit

          // 验证初始负重率
          expect(weightStore.metrics.loadRatio).toBeCloseTo(initialLoadRatio, 3)

          // 更改背包策略
          await kitStore.updateKit(kit.id, { backpack_type: newBackpackType })

          // 获取新背包策略的重量上限
          const newStrategy = BACKPACK_STRATEGIES.find(
            (s) => s.id === newBackpackType
          )
          const newWeightLimit = newStrategy?.weight_limit_kg || 15
          const newLoadRatio = totalWeightKg / newWeightLimit

          // 验证负重率已基于新策略重新计算
          expect(weightStore.metrics.loadRatio).toBeCloseTo(newLoadRatio, 3)

          // 验证总重量保持不变（只有负重率改变）
          expect(weightStore.metrics.totalWeight).toBeCloseTo(totalWeightKg, 3)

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

  // **Feature: packlight-gear-manager, Property 15: 负重率颜色映射**
  it('property: load ratio color mapping', async () => {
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

    // 生成不同负重率的装备配置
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
          const weightStore = useWeightStore()

          // 创建清单
          const kit = await kitStore.createKit(kitData.name, kitData.backpack_type)
          kitStore.currentKit = kit

          // 创建装备并添加到清单
          const createdGears: Gear[] = []
          let totalWeightG = 0

          for (const itemData of itemsData) {
            const gear = await gearStore.addGear(itemData.gear)
            createdGears.push(gear)
            await kitStore.addItemToKit(kit.id, gear.id, itemData.quantity)
            totalWeightG += gear.weight_g * itemData.quantity
          }

          // 获取背包策略的重量上限
          const backpackStrategy = BACKPACK_STRATEGIES.find(
            (s) => s.id === kit.backpack_type
          )
          const weightLimitKg = backpackStrategy?.weight_limit_kg || 15
          const totalWeightKg = totalWeightG / 1000
          const loadRatio = totalWeightKg / weightLimitKg

          // 验证颜色映射规则
          const { colorZone } = weightStore.metrics

          if (loadRatio < 0.5) {
            expect(colorZone).toBe('green')
          } else if (loadRatio >= 0.5 && loadRatio < 0.8) {
            expect(colorZone).toBe('yellow')
          } else {
            expect(colorZone).toBe('red')
          }

          // 验证负重率计算
          expect(weightStore.metrics.loadRatio).toBeCloseTo(loadRatio, 3)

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
