<template>
  <BaseCard
    hoverable
    clickable
    class="transition-all duration-300"
    @click="$emit('view-detail', gear)"
  >
    <div class="flex items-center gap-4 p-2">
      <!-- 装备图标和类型指示器 -->
      <div class="relative">
        <div 
          class="
            w-16 h-16 
            rounded-2xl 
            flex items-center justify-center
            text-3xl
            border-l-4
          "
          :class="typeStyles.background"
        >
          {{ typeStyles.icon }}
        </div>
        
        <!-- 保养提醒标识 -->
        <div 
          v-if="needsMaintenance"
          class="
            absolute -top-1 -right-1
            w-6 h-6
            bg-dopamine-yellow
            rounded-full
            flex items-center justify-center
            text-sm
            animate-pulse
          "
          title="需要保养"
        >
          🔧
        </div>
      </div>

      <!-- 装备信息 -->
      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between">
          <div class="flex-1 min-w-0">
            <h3 class="font-bold text-neutral-900 text-lg truncate">
              {{ gear.name }}
            </h3>
            <div class="flex items-center gap-4 mt-1">
              <span class="text-sm font-medium" :class="typeStyles.textColor">
                {{ typeLabel }}
              </span>
              <span class="text-sm text-neutral-600">
                {{ formatWeight(gear.weight_g) }}
              </span>
            </div>
          </div>
          
          <!-- 使用次数 -->
          <div class="text-right ml-4">
            <div class="text-sm text-neutral-500">使用次数</div>
            <div class="font-semibold text-neutral-900">
              {{ gear.usage_count }}
            </div>
          </div>
        </div>

        <!-- 保养信息 -->
        <div v-if="gear.maintenance_threshold" class="mt-2 text-xs text-neutral-500">
          保养阈值: {{ gear.maintenance_threshold }} 次
          <span v-if="gear.last_maintenance_date" class="ml-2">
            | 上次保养: {{ formatDate(gear.last_maintenance_date) }}
          </span>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="flex flex-col gap-2 ml-4">
        <button
          @click.stop="$emit('edit', gear)"
          class="
            w-12 h-12 
            min-w-[44px] min-h-[44px]
            rounded-xl 
            bg-neutral-100 
            hover:bg-dopamine-blue/10
            hover:text-dopamine-blue
            active:scale-95
            transition-all duration-300
            flex items-center justify-center
            text-lg
            touch-target
            gpu-accelerated
          "
          title="编辑"
        >
          ✏️
        </button>
        
        <button
          @click.stop="$emit('delete', gear)"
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
            touch-target
            gpu-accelerated
          "
          title="删除"
        >
          🗑️
        </button>
      </div>
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useGearStore } from '../stores/useGearStore'
import type { Gear } from '../types/models'
import BaseCard from './BaseCard.vue'

interface Props {
  gear: Gear
}

interface Emits {
  (e: 'edit', gear: Gear): void
  (e: 'delete', gear: Gear): void
  (e: 'view-detail', gear: Gear): void
}

const props = defineProps<Props>()
defineEmits<Emits>()

const gearStore = useGearStore()

// 计算是否需要保养
const needsMaintenance = computed(() => {
  return gearStore.needsMaintenance(props.gear)
})

// 装备类型样式映射
const typeStyles = computed(() => {
  if (props.gear.is_consumable) {
    return {
      icon: '🍎',
      background: 'bg-dopamine-yellow/10 border-dopamine-yellow',
      textColor: 'text-dopamine-yellow'
    }
  } else if (props.gear.is_worn) {
    return {
      icon: '👕',
      background: 'bg-dopamine-pink/10 border-dopamine-pink',
      textColor: 'text-dopamine-pink'
    }
  } else {
    return {
      icon: '🎒',
      background: 'bg-dopamine-blue/10 border-dopamine-blue',
      textColor: 'text-dopamine-blue'
    }
  }
})

// 装备类型标签
const typeLabel = computed(() => {
  if (props.gear.is_consumable) return '消耗品'
  if (props.gear.is_worn) return '穿戴品'
  return '基础装备'
})

// 格式化重量
const formatWeight = (weightG: number): string => {
  if (weightG >= 1000) {
    return `${(weightG / 1000).toFixed(2)} kg`
  }
  return `${weightG} g`
}

// 格式化日期
const formatDate = (timestamp: number): string => {
  const date = new Date(timestamp)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}
</script>