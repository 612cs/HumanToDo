import { db } from './database'
import type { Gear } from '../types/models'
import { validateGear } from './validation'
import { v4 as uuidv4 } from 'uuid'
import { 
  withRetry, 
  DatabaseError, 
  getFriendlyErrorMessage,
  emitGlobalError 
} from '../utils/errorHandler'

// 装备仓储类
export class GearRepository {
  // 获取所有装备
  async getAll(): Promise<Gear[]> {
    try {
      return await db.gear.toArray()
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
    }
  }

  // 根据 ID 获取装备
  async getById(id: string): Promise<Gear | undefined> {
    try {
      return await db.gear.get(id)
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
    }
  }

  // 创建装备（带重试机制）
  async create(gear: Omit<Gear, 'id'>): Promise<Gear> {
    // 验证数据
    validateGear(gear)

    const newGear: Gear = {
      ...gear,
      id: uuidv4(),
    }

    try {
      return await withRetry(
        async () => {
          await db.gear.add(newGear)
          return newGear
        },
        1, // 重试一次
        '创建装备'
      )
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
    }
  }

  // 更新装备（带重试机制）
  async update(id: string, updates: Partial<Gear>): Promise<void> {
    // 如果更新包含需要验证的字段，先获取完整数据进行验证
    if (
      updates.name !== undefined ||
      updates.weight_g !== undefined ||
      updates.is_consumable !== undefined ||
      updates.is_worn !== undefined ||
      updates.usage_count !== undefined ||
      updates.maintenance_threshold !== undefined
    ) {
      const existing = await this.getById(id)
      if (!existing) {
        throw new DatabaseError('装备不存在')
      }

      const merged = { ...existing, ...updates }
      validateGear(merged)
    }

    try {
      await withRetry(
        async () => {
          await db.gear.update(id, updates)
        },
        1, // 重试一次
        '更新装备'
      )
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
    }
  }

  // 删除装备
  async delete(id: string): Promise<void> {
    try {
      await withRetry(
        async () => {
          await db.gear.delete(id)
        },
        1, // 重试一次
        '删除装备'
      )
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
    }
  }

  // 根据分类查找装备
  async findByCategory(category: string): Promise<Gear[]> {
    try {
      return await db.gear.where('category').equals(category).toArray()
    } catch (error) {
      const friendlyMessage = getFriendlyErrorMessage(error as Error)
      emitGlobalError(friendlyMessage, error as Error)
      throw new DatabaseError(friendlyMessage, error as Error)
    }
  }
}
