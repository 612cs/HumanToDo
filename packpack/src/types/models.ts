// 装备数据模型
export interface Gear {
  id: string
  name: string
  weight_g: number
  category: string
  is_consumable: boolean
  is_worn: boolean
  usage_count: number
  maintenance_threshold: number | null
  last_maintenance_date: number | null
}

// 清单物品数据模型
export interface KitItem {
  gear_id: string
  quantity: number
  is_packed: boolean
}

// 清单数据模型
export interface Kit {
  id: string
  name: string
  backpack_type: number // 1=20L, 2=45L, 3=65L+
  created_at: number
  items: KitItem[]
}

// 背包策略配置
export interface BackpackStrategy {
  id: number
  name: string
  capacity_l: number
  weight_limit_kg: number
}

// 背包策略常量
export const BACKPACK_STRATEGIES: BackpackStrategy[] = [
  { id: 1, name: '轻装包', capacity_l: 20, weight_limit_kg: 8 },
  { id: 2, name: '中型包', capacity_l: 45, weight_limit_kg: 15 },
  { id: 3, name: '重装包', capacity_l: 65, weight_limit_kg: 25 },
]
