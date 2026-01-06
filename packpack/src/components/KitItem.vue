<template>
  <div
    class="
      flex items-center gap-4
      bg-white 
      rounded-2xl 
      p-4 
      shadow-md
      border-l-4
      transition-all duration-300
      hover:shadow-lg
    "
    :class="borderColorClass"
  >
    <!-- 打包状态复选框 -->
    <div class="flex-shrink-0 p-2">
      <input
        :checked="item.is_packed"
        type="checkbox"
        class="
          w-6 h-6 
          min-w-[24px] min-h-[24px]
          text-dopamine-green 
          focus:ring-dopamine-green 
          rounded
          cursor-pointer
          touch-target
        "
        @change="handleTogglePacked"
      />
    </div>

    <!-- 装备图标 -->
    <div
      class="
        w-12 h-12 
        rounded-xl 
        flex items-center justify-center
        text-2xl
        flex-shrink-0
      "
      :class="iconBackgroundClass"
    >
      {{ gearIcon }}
    </div>

    <!-- 装备信息 -->
    <div class="flex-1 min-w-0">
      <div class="flex items-center gap-2 mb-1">
        <h3 class="font-semibold text-neutral-900 truncate">
          {{ gear?.name || '未知装备' }}
        </h3>
        <!-- 保养提醒 -->
        <span
          v-if="gear && gearStore.needsMaintenance(gear)"
          class="text-lg"
          title="需要保养"
        >
          🔧
        </span>
      </div>
      
      <div class="flex items-center gap-4 text-sm text-neutral-600">
        <span>{{ formatWeight(totalWeight) }}</span>
        <span>{{ gear?.category || '未分类' }}</span>
        <span v-if="gear">使用 {{ gear.usage_count }} 次</span>
      </div>
    </div>

    <!-- 数量控制 -->
    <div class="flex items-center gap-2 flex-shrink-0">
      <button
        @click="decrementQuantity"
        :disabled="item.quantity <= 1"
        class="
          w-10 h-10 
          min-w-[44px] min-h-[44px]
          rounded-lg 
          bg-neutral-100 
          hover:bg-dopamine-red/10
          hover:text-dopamine-red
          disabled:opacity-50 
          disabled:cursor-not-allowed
          active:scale-95
          transition-all duration-300
          flex items-center justify-center
          text-lg font-bold
          touch-target
          gpu-accelerated
        "
      >
        −
      </button>
      
      <span class="
        w-12 text-center 
        font-semibold text-neutral-900
        text-lg
        selectable-text
      ">
        {{ item.quantity }}
      </span>
      
      <button
        @click="incrementQuantity"
        :disabled="item.quantity >= 99"
        class="
          w-10 h-10 
          min-w-[44px] min-h-[44px]
          rounded-lg 
          bg-neutral-100 
          hover:bg-dopamine-green/10
          hover:text-dopamine-green
          disabled:opacity-50 
          disabled:cursor-not-allowed
          active:scale-95
          transition-all duration-300
          flex items-center justify-center
          text-lg font-bold
          touch-target
          gpu-accelerated
        "
      >
        +
      </button>
    </div>

    <!-- 删除按钮 -->
    <button
      @click="handleRemove"
      class="
        w-12 h-12 
        min-w-[44px] min-h-[44px]
        rounded-xl 
        bg-neutral-100 
        hover:bg-dopamine-red/10
        hover:text-dopamine-red
        active:scale-95
        transition-all duration-300
        flex items-center justify-center
        text-lg
        flex-shrink-0
        touch-target
        gpu-accelerated
      "
      title="移除物品"
    >
      🗑️
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useGearStore } from '../stores/useGearStore'
import { useKitStore } from '../stores/useKitStore'
import type { KitItem } from '../types/models'

interface Props {
  kitId: string
  item: KitItem
}

interface Emits {
  (e: 'remove'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const gearStore = useGearStore()
const kitStore = useKitStore()

// 获取装备信息
const gear = computed(() => {
  return gearStore.gears.find(g => g.id === props.item.gear_id)
})

// 装备图标
const gearIcon = computed(() => {
  if (!gear.value) return '❓'
  
  if (gear.value.is_consumable) return '🍎'
  if (gear.value.is_worn) return '👕'
  return '🎒'
})

// 图标背景颜色
const iconBackgroundClass = computed(() => {
  if (!gear.value) return 'bg-neutral-100'
  
  if (gear.value.is_consumable) return 'bg-dopamine-yellow/10'
  if (gear.value.is_worn) return 'bg-dopamine-pink/10'
  return 'bg-dopamine-blue/10'
})

// 边框颜色
const borderColorClass = computed(() => {
  if (!gear.value) return 'border-neutral-300'
  
  if (gear.value.is_consumable) return 'border-dopamine-yellow'
  if (gear.value.is_worn) return 'border-dopamine-pink'
  return 'border-dopamine-blue'
})

// 总重量
const totalWeight = computed(() => {
  if (!gear.value) return 0
  return gear.value.weight_g * props.item.quantity
})

// 格式化重量
const formatWeight = (grams: number): string => {
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(2)} kg`
  }
  return `${grams} g`
}

// 切换打包状态
const handleTogglePacked = async () => {
  try {
    await kitStore.toggleItemPacked(props.kitId, props.item.gear_id)
  } catch (error) {
    console.error('Failed to toggle packed status:', error)
  }
}

// 增加数量
const incrementQuantity = async () => {
  if (props.item.quantity >= 99) return
  
  try {
    await kitStore.addItemToKit(props.kitId, props.item.gear_id, 1)
  } catch (error) {
    console.error('Failed to increment quantity:', error)
  }
}

// 减少数量
const decrementQuantity = async () => {
  if (props.item.quantity <= 1) return
  
  try {
    // 找到当前清单并直接修改数量
    const kit = kitStore.kits.find(k => k.id === props.kitId)
    if (!kit) return
    
    const item = kit.items.find(i => i.gear_id === props.item.gear_id)
    if (!item) return
    
    item.quantity -= 1
    
    // 创建普通对象副本
    const itemsCopy = JSON.parse(JSON.stringify(kit.items))
    await kitStore.updateKit(props.kitId, { items: itemsCopy })
  } catch (error) {
    console.error('Failed to decrement quantity:', error)
  }
}

// 移除物品
const handleRemove = () => {
  emit('remove')
}
</script>