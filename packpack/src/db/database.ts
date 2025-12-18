import Dexie, { type EntityTable } from 'dexie'
import type { Gear, Kit } from '../types/models'

// PackLight 数据库类
export class PackLightDatabase extends Dexie {
  gear!: EntityTable<Gear, 'id'>
  kits!: EntityTable<Kit, 'id'>

  constructor() {
    super('PackLightDB')

    // 定义数据库 schema
    this.version(1).stores({
      gear: 'id, name, category, is_consumable, is_worn',
      kits: 'id, name, created_at',
    })
  }
}

// 导出数据库实例
export const db = new PackLightDatabase()
