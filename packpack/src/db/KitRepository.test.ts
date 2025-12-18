import { describe, it, expect, beforeEach } from 'vitest'
import * as fc from 'fast-check'
import { GearRepository } from './GearRepository'
import { KitRepository } from './KitRepository'
import { db } from './database'
import type { Kit } from '../types/models'

describe('KitRepository', () => {
  let gearRepo: GearRepository
  let kitRepo: KitRepository

  beforeEach(async () => {
    gearRepo = new GearRepository()
    kitRepo = new KitRepository()
    // 清空数据库
    await db.gear.clear()
    await db.kits.clear()
  })

  // **Feature: packlight-gear-manager, Property 16: 级联操作事务一致性**
  it('property: cascade operation transaction consistency', async () => {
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
          // 创建装备
          const gear = await gearRepo.create(gearData)

          // 创建多个清单，每个清单都包含这个装备
          const kits: Kit[] = []
          for (const kitData of kitsData) {
            const kit = await kitRepo.create({
              ...kitData,
              created_at: Date.now(),
              items: [
                {
                  gear_id: gear.id,
                  quantity: 1,
                  is_packed: false,
                },
              ],
            })
            kits.push(kit)
          }

          // 验证：所有清单都包含这个装备
          for (const kit of kits) {
            const retrieved = await kitRepo.getById(kit.id)
            expect(retrieved).toBeDefined()
            expect(retrieved?.items.length).toBe(1)
            expect(retrieved?.items[0].gear_id).toBe(gear.id)
          }

          // 执行级联删除：删除装备
          await gearRepo.delete(gear.id)
          await kitRepo.removeGearFromAllKits(gear.id)

          // 验证：装备已从装备库中删除
          const deletedGear = await gearRepo.getById(gear.id)
          expect(deletedGear).toBeUndefined()

          // 验证：所有清单中都不再包含这个装备
          for (const kit of kits) {
            const retrieved = await kitRepo.getById(kit.id)
            expect(retrieved).toBeDefined()
            expect(retrieved?.items.length).toBe(0)
          }

          // 清理
          for (const kit of kits) {
            await kitRepo.delete(kit.id)
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})
