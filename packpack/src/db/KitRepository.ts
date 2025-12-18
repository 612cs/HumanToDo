import { db } from './database'
import type { Kit } from '../types/models'
import { validateKit } from './validation'
import { v4 as uuidv4 } from 'uuid'

// 清单仓储类
export class KitRepository {
  // 获取所有清单
  async getAll(): Promise<Kit[]> {
    try {
      return await db.kits.toArray()
    } catch (error) {
      console.error('获取清单列表失败:', error)
      throw new Error('获取清单列表失败，请重试')
    }
  }

  // 根据 ID 获取清单
  async getById(id: string): Promise<Kit | undefined> {
    try {
      return await db.kits.get(id)
    } catch (error) {
      console.error('获取清单失败:', error)
      throw new Error('获取清单失败，请重试')
    }
  }

  // 创建清单（带重试机制）
  async create(kit: Omit<Kit, 'id'>): Promise<Kit> {
    // 验证数据
    validateKit(kit)

    const newKit: Kit = {
      ...kit,
      id: uuidv4(),
    }

    try {
      await db.kits.add(newKit)
      return newKit
    } catch (error) {
      console.error('创建清单失败，尝试重试:', error)
      // 重试一次
      try {
        await db.kits.add(newKit)
        return newKit
      } catch (retryError) {
        console.error('创建清单重试失败:', retryError)
        throw new Error('创建清单失败，请重试')
      }
    }
  }

  // 更新清单（带重试机制）
  async update(id: string, updates: Partial<Kit>): Promise<void> {
    // 如果更新包含需要验证的字段，先获取完整数据进行验证
    if (
      updates.name !== undefined ||
      updates.backpack_type !== undefined ||
      updates.items !== undefined
    ) {
      const existing = await this.getById(id)
      if (!existing) {
        throw new Error('清单不存在')
      }

      const merged = { ...existing, ...updates }
      validateKit(merged)
    }

    try {
      await db.kits.update(id, updates)
    } catch (error) {
      console.error('更新清单失败，尝试重试:', error)
      // 重试一次
      try {
        await db.kits.update(id, updates)
      } catch (retryError) {
        console.error('更新清单重试失败:', retryError)
        throw new Error('更新清单失败，请重试')
      }
    }
  }

  // 删除清单
  async delete(id: string): Promise<void> {
    try {
      await db.kits.delete(id)
    } catch (error) {
      console.error('删除清单失败:', error)
      throw new Error('删除清单失败，请重试')
    }
  }

  // 从所有清单中移除指定装备（级联删除）
  async removeGearFromAllKits(gearId: string): Promise<void> {
    try {
      // 使用事务确保原子性
      await db.transaction('rw', db.kits, async () => {
        const allKits = await db.kits.toArray()

        for (const kit of allKits) {
          const hadItem = kit.items.some((item) => item.gear_id === gearId)
          if (hadItem) {
            const updatedItems = kit.items.filter(
              (item) => item.gear_id !== gearId
            )
            await db.kits.update(kit.id, { items: updatedItems })
          }
        }
      })
    } catch (error) {
      console.error('从清单中移除装备失败:', error)
      throw new Error('从清单中移除装备失败，请重试')
    }
  }
}
