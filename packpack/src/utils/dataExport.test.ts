import { describe, it, expect, beforeEach, vi } from 'vitest'
import { 
  exportAllData, 
  exportGearsAsCSV, 
  validateImportData, 
  importData 
} from './dataExport'
import { db } from '../db/database'
import type { Gear, Kit } from '../types/models'

// Mock the database
vi.mock('../db/database', () => ({
  db: {
    gear: {
      toArray: vi.fn(),
      clear: vi.fn(),
      bulkAdd: vi.fn()
    },
    kits: {
      toArray: vi.fn(),
      clear: vi.fn(),
      bulkAdd: vi.fn()
    },
    transaction: vi.fn()
  }
}))

describe('Data Export Utils', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should export all data with correct structure', async () => {
    const mockGears: Gear[] = [
      {
        id: 'gear1',
        name: '测试装备',
        weight_g: 500,
        category: 'shelter',
        is_consumable: false,
        is_worn: false,
        usage_count: 0,
        maintenance_threshold: null,
        last_maintenance_date: null
      }
    ]

    const mockKits: Kit[] = [
      {
        id: 'kit1',
        name: '测试清单',
        backpack_type: 2,
        created_at: Date.now(),
        items: []
      }
    ]

    vi.mocked(db.gear.toArray).mockResolvedValue(mockGears)
    vi.mocked(db.kits.toArray).mockResolvedValue(mockKits)

    const exportData = await exportAllData()

    expect(exportData).toHaveProperty('version')
    expect(exportData).toHaveProperty('timestamp')
    expect(exportData).toHaveProperty('gears')
    expect(exportData).toHaveProperty('kits')
    expect(exportData.gears).toEqual(mockGears)
    expect(exportData.kits).toEqual(mockKits)
    expect(typeof exportData.timestamp).toBe('number')
  })

  it('should export gears as CSV with correct format', async () => {
    const mockGears: Gear[] = [
      {
        id: 'gear1',
        name: '测试装备',
        weight_g: 500,
        category: 'shelter',
        is_consumable: false,
        is_worn: false,
        usage_count: 5,
        maintenance_threshold: 10,
        last_maintenance_date: 1640995200000 // 2022-01-01
      }
    ]

    vi.mocked(db.gear.toArray).mockResolvedValue(mockGears)

    const csvContent = await exportGearsAsCSV()

    expect(csvContent).toContain('名称')
    expect(csvContent).toContain('重量(g)')
    expect(csvContent).toContain('测试装备')
    expect(csvContent).toContain('500')
    expect(csvContent).toContain('shelter')
    expect(csvContent).toContain('否') // is_consumable
    expect(csvContent).toContain('否') // is_worn
    expect(csvContent).toContain('5') // usage_count
    expect(csvContent).toContain('10') // maintenance_threshold
  })

  it('should validate import data correctly', () => {
    const validData = {
      version: '1.0.0',
      timestamp: Date.now(),
      gears: [
        {
          id: 'gear1',
          name: '测试装备',
          weight_g: 500
        }
      ],
      kits: [
        {
          id: 'kit1',
          name: '测试清单',
          items: []
        }
      ]
    }

    expect(validateImportData(validData)).toBe(true)

    // 测试无效数据
    expect(validateImportData(null)).toBe(false)
    expect(validateImportData({})).toBe(false)
    expect(validateImportData({ version: '1.0.0' })).toBe(false)
    expect(validateImportData({ 
      version: '1.0.0', 
      timestamp: Date.now(), 
      gears: 'invalid', 
      kits: [] 
    })).toBe(false)
  })

  it('should import data correctly', async () => {
    const importData_mock = {
      version: '1.0.0',
      timestamp: Date.now(),
      gears: [
        {
          id: 'gear1',
          name: '测试装备',
          weight_g: 500,
          category: 'shelter',
          is_consumable: false,
          is_worn: false,
          usage_count: 0,
          maintenance_threshold: null,
          last_maintenance_date: null
        }
      ],
      kits: [
        {
          id: 'kit1',
          name: '测试清单',
          backpack_type: 2,
          created_at: Date.now(),
          items: []
        }
      ]
    }

    // Mock transaction
    vi.mocked(db.transaction).mockImplementation(() => {
      return Promise.resolve() as any
    })

    await importData(importData_mock)

    expect(db.transaction).toHaveBeenCalled()
  })

  it('should handle export errors gracefully', async () => {
    vi.mocked(db.gear.toArray).mockRejectedValue(new Error('Database error'))

    await expect(exportAllData()).rejects.toThrow('导出数据失败，请重试')
  })

  it('should handle CSV export errors gracefully', async () => {
    vi.mocked(db.gear.toArray).mockRejectedValue(new Error('Database error'))

    await expect(exportGearsAsCSV()).rejects.toThrow('导出 CSV 失败，请重试')
  })

  it('should handle import errors gracefully', async () => {
    const invalidData = {
      version: '1.0.0',
      timestamp: Date.now(),
      gears: [{ invalid: 'data' }],
      kits: []
    }

    await expect(importData(invalidData as any)).rejects.toThrow('导入数据格式不正确')
  })
})