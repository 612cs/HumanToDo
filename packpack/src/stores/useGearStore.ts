import { defineStore } from 'pinia'
import { ref } from 'vue'
import { GearRepository } from '../db/GearRepository'
import type { Gear } from '../types/models'

export const useGearStore = defineStore('gear', () => {
  const gears = ref<Gear[]>([])
  const gearRepository = new GearRepository()

  // 加载所有装备
  async function loadGears(): Promise<void> {
    gears.value = await gearRepository.getAll()
  }

  // 添加装备
  async function addGear(gear: Omit<Gear, 'id'>): Promise<Gear> {
    const created = await gearRepository.create(gear)
    gears.value.push(created)
    return created
  }

  // 更新装备
  async function updateGear(id: string, updates: Partial<Gear>): Promise<void> {
    await gearRepository.update(id, updates)
    const index = gears.value.findIndex((g) => g.id === id)
    if (index !== -1) {
      gears.value[index] = { ...gears.value[index], ...updates } as Gear
    }
  }

  // 删除装备
  async function deleteGear(id: string): Promise<void> {
    await gearRepository.delete(id)
    gears.value = gears.value.filter((g) => g.id !== id)

    // 触发清单更新（级联删除）
    const { useKitStore } = await import('./useKitStore')
    const kitStore = useKitStore()
    await kitStore.removeGearFromAllKits(id)
  }

  // 增加使用次数
  async function incrementUsageCount(id: string): Promise<void> {
    const gear = gears.value.find((g) => g.id === id)
    if (!gear) return

    const newCount = gear.usage_count + 1
    await updateGear(id, { usage_count: newCount })
  }

  // 执行保养操作
  async function performMaintenance(id: string): Promise<void> {
    await updateGear(id, {
      usage_count: 0,
      last_maintenance_date: Date.now(),
    })
  }

  // 判断是否需要保养
  function needsMaintenance(gear: Gear): boolean {
    if (!gear.maintenance_threshold) return false
    return gear.usage_count >= gear.maintenance_threshold
  }

  return {
    gears,
    loadGears,
    addGear,
    updateGear,
    deleteGear,
    incrementUsageCount,
    performMaintenance,
    needsMaintenance,
  }
})
