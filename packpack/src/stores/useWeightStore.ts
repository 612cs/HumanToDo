import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useGearStore } from './useGearStore'
import { useKitStore } from './useKitStore'
import { BACKPACK_STRATEGIES } from '../types/models'

export interface WeightMetrics {
  totalWeight: number // 总重量 (kg)
  baseWeight: number // 基础重量 (kg)
  loadRatio: number // 负重率 (0-1)
  colorZone: 'green' | 'yellow' | 'red'
  warningMessage: string
}

export const useWeightStore = defineStore('weight', () => {
  const gearStore = useGearStore()
  const kitStore = useKitStore()

  // 计算重量指标
  const metrics = computed<WeightMetrics>(() => {
    const kit = kitStore.currentKit
    if (!kit) {
      return {
        totalWeight: 0,
        baseWeight: 0,
        loadRatio: 0,
        colorZone: 'green',
        warningMessage: '',
      }
    }

    let totalWeightG = 0
    let baseWeightG = 0

    for (const item of kit.items) {
      const gear = gearStore.gears.find((g) => g.id === item.gear_id)
      if (!gear) continue

      const itemWeight = gear.weight_g * item.quantity
      totalWeightG += itemWeight

      // 基础重量：排除消耗品和穿戴品
      if (!gear.is_consumable && !gear.is_worn) {
        baseWeightG += itemWeight
      }
    }

    const totalWeight = totalWeightG / 1000
    const baseWeight = baseWeightG / 1000

    // 获取背包策略
    const backpackStrategy = BACKPACK_STRATEGIES.find(
      (s) => s.id === kit.backpack_type
    )
    const weightLimit = backpackStrategy?.weight_limit_kg || 15
    const loadRatio = totalWeight / weightLimit

    // 确定颜色区域和警告消息
    let colorZone: 'green' | 'yellow' | 'red'
    let warningMessage = ''

    if (loadRatio < 0.5) {
      colorZone = 'green'
      warningMessage = '负重舒适，轻松出行！'
    } else if (loadRatio < 0.8) {
      colorZone = 'yellow'
      warningMessage = '负重适中，注意体力分配'
    } else if (loadRatio < 1.0) {
      colorZone = 'red'
      warningMessage = '负重较重，建议精简装备'
    } else {
      colorZone = 'red'
      warningMessage = '⚠️ 膝盖在报警！负重超标！'
    }

    return {
      totalWeight,
      baseWeight,
      loadRatio,
      colorZone,
      warningMessage,
    }
  })

  return { metrics }
})
