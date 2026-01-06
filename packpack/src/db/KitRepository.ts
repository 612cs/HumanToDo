import { db } from './database'
import type { Kit } from '../types/models'
import { validateKit } from './validation'
import { v4 as uuidv4 } from 'uuid'
import { 
  withRetry, 
  DatabaseError, 
  getFriendlyErrorMessage,
  emitGlobalError 
} from '../utils/errorHandler'

// 清单仓储类
export class KitRepository {
  // 获取所有清单
  async getAll(): Promise<Kit[]> {
    try {
      return await db.kits.toArray()
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
    }
  }

  // 根据 ID 获取清单
  async getById(id: string): Promise<Kit | undefined> {
    try {
      return await db.kits.get(id)
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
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
      return await withRetry(
        async () => {
          await db.kits.add(newKit)
          return newKit
        },
        1, // 重试一次
        '创建清单'
      )
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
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
        throw new DatabaseError('清单不存在')
      }

      const merged = { ...existing, ...updates }
      validateKit(merged)
    }

    try {
      await withRetry(
        async () => {
          await db.kits.update(id, updates)
        },
        1, // 重试一次
        '更新清单'
      )
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
    }
  }

  // 删除清单
  async delete(id: string): Promise<void> {
    try {
      await withRetry(
        async () => {
          await db.kits.delete(id)
        },
        1, // 重试一次
        '删除清单'
      )
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
    }
  }

  // 从所有清单中移除指定装备（级联删除）
  async removeGearFromAllKits(gearId: string): Promise<void> {
    try {
      await withRetry(
        async () => {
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
        },
        1, // 重试一次
        '级联删除装备'
      )
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
    }
  }
}
