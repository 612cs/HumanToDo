import type { Gear, Kit } from '../types/models'

// 验证错误类
export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

// 验证装备数据
export function validateGear(gear: Omit<Gear, 'id'>): void {
  // 名称非空
  if (!gear.name || gear.name.trim().length === 0) {
    throw new ValidationError('装备名称不能为空')
  }

  // 重量必须大于 0
  if (gear.weight_g <= 0) {
    throw new ValidationError('装备重量必须大于 0')
  }

  // 消耗品和穿戴品不能同时为 true
  if (gear.is_consumable && gear.is_worn) {
    throw new ValidationError('装备不能同时是消耗品和穿戴品')
  }

  // 使用次数必须 >= 0
  if (gear.usage_count < 0) {
    throw new ValidationError('使用次数不能为负数')
  }

  // 保养阈值如果设置，必须 > 0
  if (gear.maintenance_threshold !== null && gear.maintenance_threshold <= 0) {
    throw new ValidationError('保养阈值必须大于 0')
  }
}

// 验证清单数据
export function validateKit(kit: Omit<Kit, 'id'>): void {
  // 名称非空
  if (!kit.name || kit.name.trim().length === 0) {
    throw new ValidationError('清单名称不能为空')
  }

  // 背包类型必须是 1, 2, 3
  if (![1, 2, 3].includes(kit.backpack_type)) {
    throw new ValidationError('背包类型必须是 1（轻装包）、2（中型包）或 3（重装包）')
  }

  // 验证物品列表
  for (const item of kit.items) {
    if (item.quantity < 1) {
      throw new ValidationError('物品数量必须至少为 1')
    }
  }
}
