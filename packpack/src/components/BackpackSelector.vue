<template>
  <div class="space-y-3">
    <label class="block text-sm font-medium text-neutral-900">
      选择背包策略
    </label>
    
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <button
        v-for="strategy in BACKPACK_STRATEGIES"
        :key="strategy.id"
        @click="selectStrategy(strategy.id)"
        class="
          p-4 
          rounded-2xl 
          border-2 
          transition-all duration-300
          text-left
          active:scale-95
        "
        :class="getStrategyClasses(strategy.id)"
      >
        <div class="font-semibold text-neutral-900">
          {{ strategy.name }}
        </div>
        <div class="text-sm text-neutral-600 mt-1">
          {{ strategy.capacity_l }}L / {{ strategy.weight_limit_kg }}kg
        </div>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BACKPACK_STRATEGIES } from '../types/models'

interface Props {
  selectedStrategy: number | null
}

interface Emits {
  (e: 'update:selectedStrategy', strategyId: number): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

function selectStrategy(strategyId: number) {
  emit('update:selectedStrategy', strategyId)
}

function getStrategyClasses(strategyId: number) {
  const isSelected = props.selectedStrategy === strategyId
  
  if (isSelected) {
    return 'border-dopamine-purple bg-dopamine-purple/5 shadow-dopamine'
  } else {
    return 'border-neutral-200 bg-white hover:border-dopamine-purple/50 hover:bg-dopamine-purple/5'
  }
}
</script>