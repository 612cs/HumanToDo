import { defineStore } from 'pinia'
import { ref } from 'vue'
import { KitRepository } from '../db/KitRepository'
import type { Kit } from '../types/models'
import { useGearStore } from './useGearStore'

export const useKitStore = defineStore('kit', () => {
  const kits = ref<Kit[]>([])
  const currentKit = ref<Kit | null>(null)
  const kitRepository = new KitRepository()

  // 加载所有清单
  async function loadKits(): Promise<void> {
    kits.value = await kitRepository.getAll()
  }

  // 创建清单
  async function createKit(name: string, backpackType: number): Promise<Kit> {
    const kit = await kitRepository.create({
      name,
      backpack_type: backpackType,
      created_at: Date.now(),
      items: [],
    })
    kits.value.push(kit)
    return kit
  }

  // 更新清单
  async function updateKit(id: string, updates: Partial<Kit>): Promise<void> {
    await kitRepository.update(id, updates)
    const index = kits.value.findIndex((k) => k.id === id)
    if (index !== -1) {
      kits.value[index] = { ...kits.value[index], ...updates } as Kit
    }
    if (currentKit.value?.id === id) {
      currentKit.value = { ...currentKit.value, ...updates } as Kit
    }
  }

  // 删除清单
  async function deleteKit(id: string): Promise<void> {
    await kitRepository.delete(id)
    kits.value = kits.value.filter((k) => k.id !== id)
    if (currentKit.value?.id === id) {
      currentKit.value = null
    }
  }

  // 向清单添加物品（去重累加）
  async function addItemToKit(
    kitId: string,
    gearId: string,
    quantity: number
  ): Promise<void> {
    const kit = kits.value.find((k) => k.id === kitId)
    if (!kit) return

    const existingItem = kit.items.find((item) => item.gear_id === gearId)
    if (existingItem) {
      // 去重累加：增加数量
      existingItem.quantity += quantity
    } else {
      // 新增物品
      kit.items.push({ gear_id: gearId, quantity, is_packed: false })
    }

    // 创建普通对象副本以避免响应式对象克隆问题
    const itemsCopy = JSON.parse(JSON.stringify(kit.items))
    await kitRepository.update(kitId, { items: itemsCopy })
  }

  // 从清单移除物品
  async function removeItemFromKit(
    kitId: string,
    gearId: string
  ): Promise<void> {
    const kit = kits.value.find((k) => k.id === kitId)
    if (!kit) return

    kit.items = kit.items.filter((item) => item.gear_id !== gearId)
    // 创建普通对象副本
    const itemsCopy = JSON.parse(JSON.stringify(kit.items))
    await kitRepository.update(kitId, { items: itemsCopy })
  }

  // 从所有清单中移除指定装备（级联删除）
  async function removeGearFromAllKits(gearId: string): Promise<void> {
    await kitRepository.removeGearFromAllKits(gearId)

    // 更新本地状态
    for (const kit of kits.value) {
      const hadItem = kit.items.some((item) => item.gear_id === gearId)
      if (hadItem) {
        kit.items = kit.items.filter((item) => item.gear_id !== gearId)
      }
    }

    // 更新当前清单
    if (currentKit.value) {
      currentKit.value.items = currentKit.value.items.filter(
        (item) => item.gear_id !== gearId
      )
    }
  }

  // 切换物品打包状态（并增加装备使用次数）
  async function toggleItemPacked(
    kitId: string,
    gearId: string
  ): Promise<void> {
    const kit = kits.value.find((k) => k.id === kitId)
    if (!kit) return

    const item = kit.items.find((i) => i.gear_id === gearId)
    if (!item) return

    const wasPacked = item.is_packed
    item.is_packed = !item.is_packed

    // 如果从未打包变为已打包，增加装备使用次数
    if (!wasPacked && item.is_packed) {
      const gearStore = useGearStore()
      await gearStore.incrementUsageCount(gearId)
    }

    // 创建普通对象副本
    const itemsCopy = JSON.parse(JSON.stringify(kit.items))
    await kitRepository.update(kitId, { items: itemsCopy })
  }

  return {
    kits,
    currentKit,
    loadKits,
    createKit,
    updateKit,
    deleteKit,
    addItemToKit,
    removeItemFromKit,
    removeGearFromAllKits,
    toggleItemPacked,
  }
})
