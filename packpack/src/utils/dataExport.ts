import { db } from '../db/database'
import type { Gear, Kit } from '../types/models'

// 导出数据类型
export interface ExportData {
  version: string
  timestamp: number
  gears: Gear[]
  kits: Kit[]
}

// 导出所有数据为 JSON
export async function exportAllData(): Promise<ExportData> {
  try {
    const [gears, kits] = await Promise.all([
      db.gear.toArray(),
      db.kits.toArray()
    ])

    return {
      version: '1.0.0',
      timestamp: Date.now(),
      gears,
      kits
    }
  } catch (error) {
    console.error('导出数据失败:', error)
    throw new Error('导出数据失败，请重试')
  }
}

// 下载 JSON 文件
export function downloadJSON(data: ExportData, filename?: string): void {
  const jsonString = JSON.stringify(data, null, 2)
  const blob = new Blob([jsonString], { type: 'application/json' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename || `packlight-backup-${new Date().toISOString().split('T')[0]}.json`
  
  // 触发下载
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  // 清理 URL
  URL.revokeObjectURL(url)
}

// 导出为 CSV 格式（装备列表）
export async function exportGearsAsCSV(): Promise<string> {
  try {
    const gears = await db.gear.toArray()
    
    // CSV 头部
    const headers = [
      '名称',
      '重量(g)',
      '分类',
      '是否消耗品',
      '是否穿戴品',
      '使用次数',
      '保养阈值',
      '上次保养日期'
    ]

    // CSV 数据行
    const rows = gears.map(gear => [
      gear.name,
      gear.weight_g.toString(),
      gear.category,
      gear.is_consumable ? '是' : '否',
      gear.is_worn ? '是' : '否',
      gear.usage_count.toString(),
      gear.maintenance_threshold?.toString() || '',
      gear.last_maintenance_date ? new Date(gear.last_maintenance_date).toLocaleDateString() : ''
    ])

    // 组合 CSV 内容
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n')

    return csvContent
  } catch (error) {
    console.error('导出 CSV 失败:', error)
    throw new Error('导出 CSV 失败，请重试')
  }
}

// 下载 CSV 文件
export function downloadCSV(csvContent: string, filename?: string): void {
  // 添加 BOM 以支持中文
  const bom = '\uFEFF'
  const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename || `packlight-gears-${new Date().toISOString().split('T')[0]}.csv`
  
  // 触发下载
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  // 清理 URL
  URL.revokeObjectURL(url)
}

// 验证导入数据格式
export function validateImportData(data: any): data is ExportData {
  if (!data || typeof data !== 'object') {
    return false
  }

  // 检查必需字段
  if (!data.version || !data.timestamp || !Array.isArray(data.gears) || !Array.isArray(data.kits)) {
    return false
  }

  // 简单验证装备数据结构
  for (const gear of data.gears) {
    if (!gear.id || !gear.name || typeof gear.weight_g !== 'number') {
      return false
    }
  }

  // 简单验证清单数据结构
  for (const kit of data.kits) {
    if (!kit.id || !kit.name || !Array.isArray(kit.items)) {
      return false
    }
  }

  return true
}

// 导入数据（覆盖现有数据）
export async function importData(data: ExportData): Promise<void> {
  if (!validateImportData(data)) {
    throw new Error('导入数据格式不正确')
  }

  try {
    // 使用事务确保原子性
    await db.transaction('rw', [db.gear, db.kits], async () => {
      // 清空现有数据
      await db.gear.clear()
      await db.kits.clear()

      // 导入新数据
      await db.gear.bulkAdd(data.gears)
      await db.kits.bulkAdd(data.kits)
    })

    console.log('数据导入成功')
  } catch (error) {
    console.error('导入数据失败:', error)
    throw new Error('导入数据失败，请检查文件格式')
  }
}