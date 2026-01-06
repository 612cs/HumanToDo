import Dexie, { type EntityTable } from 'dexie'
import type { Gear, Kit } from '../types/models'
import { 
  checkIndexedDBSupport, 
  checkStorageQuota, 
  emitGlobalError,
  DatabaseError
} from '../utils/errorHandler'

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

    // 监听数据库阻塞事件
    this.on('blocked', () => {
      console.warn('数据库被阻塞，可能有其他标签页正在使用')
      emitGlobalError('数据库被占用，请关闭其他标签页后重试')
    })
  }

  // 初始化数据库连接（带支持检测）
  async initialize(): Promise<void> {
    // 检测 IndexedDB 支持
    if (!checkIndexedDBSupport()) {
      throw new DatabaseError('您的浏览器不支持本地存储，请使用现代浏览器')
    }

    try {
      // 打开数据库连接
      await this.open()
      
      // 检查存储配额
      const quota = await checkStorageQuota()
      if (quota.usagePercentage > 90) {
        console.warn('存储空间使用率过高:', quota)
        emitGlobalError('存储空间不足，建议清理浏览器数据')
      }

      console.log('数据库初始化成功')
    } catch (error) {
      console.error('数据库初始化失败:', error)
      throw new DatabaseError('数据库初始化失败', error as Error)
    }
  }

  // 获取存储使用情况
  async getStorageInfo() {
    return await checkStorageQuota()
  }
}

// 导出数据库实例
export const db = new PackLightDatabase()
