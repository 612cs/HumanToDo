import { db } from './database'
import type { Gear } from '../types/models'
import { validateGear } from './validation'
import { v4 as uuidv4 } from 'uuid'

// 装备仓储类
export class GearRepository {
  // 获取所有装备
  async getAll(): Promise<Gear[]> {
    try {
      return await db.gear.toArray()
    } catch (error) {
      console.error('获取装备列表失败:', error)
      throw new Error('获取装备列表失败，请重试')
    }
  }

  // 根据 ID 获取装备
  async getById(id: string): Promise<Gear | undefined> {
    try {
      return await db.gear.get(id)
    } catch (error) {
      console.error('获取装备失败:', error)
      throw new Error('获取装备失败，请重试')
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
      await db.gear.add(newGear)
      return newGear
    } catch (error) {
      console.error('创建装备失败，尝试重试:', error)
      // 重试一次
      try {
        await db.gear.add(newGear)
        return newGear
      } catch (retryError) {
        console.error('创建装备重试失败:', retryError)
        throw new Error('创建装备失败，请重试')
      }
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
        throw new Error('装备不存在')
      }

      const merged = { ...existing, ...updates }
      validateGear(merged)
    }

    try {
      await db.gear.update(id, updates)
    } catch (error) {
      console.error('更新装备失败，尝试重试:', error)
      // 重试一次
      try {
        await db.gear.update(id, updates)
      } catch (retryError) {
        console.error('更新装备重试失败:', retryError)
        throw new Error('更新装备失败，请重试')
      }
    }
  }

  // 删除装备
  async delete(id: string): Promise<void> {
    try {
      await db.gear.delete(id)
    } catch (error) {
      console.error('删除装备失败:', error)
      throw new Error('删除装备失败，请重试')
    }
  }

  // 根据分类查找装备
  async findByCategory(category: string): Promise<Gear[]> {
    try {
      return await db.gear.where('category').equals(category).toArray()
    } catch (error) {
      console.error('按分类查找装备失败:', error)
      throw new Error('查找装备失败，请重试')
    }
  }
}
