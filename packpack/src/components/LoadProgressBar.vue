<template>
  <div class="relative w-full h-8 bg-neutral-200 rounded-full overflow-hidden">
    <!-- 进度填充 -->
    <div 
      class="
        absolute inset-y-0 left-0
        transition-all duration-300 ease-out
        rounded-full
      "
      :class="progressColorClass"
      :style="{ width: `${Math.min(loadRatio * 100, 100)}%` }"
    >
      <!-- 动画光泽效果 -->
      <div 
        v-if="showShimmer"
        class="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"
      ></div>
    </div>
    
    <!-- 百分比文字 -->
    <div class="absolute inset-0 flex items-center justify-center">
      <span class="text-sm font-bold text-neutral-900">
        {{ Math.round(loadRatio * 100) }}%
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  loadRatio: number // 负重率 (0-1)
  colorZone: 'green' | 'yellow' | 'red'
  showShimmer?: boolean // 是否显示光泽动画
}

const props = withDefaults(defineProps<Props>(), {
  showShimmer: true
})

// 根据颜色区域计算进度条颜色类
const progressColorClass = computed(() => {
  switch (props.colorZone) {
    case 'green':
      return 'bg-dopamine-green'
    case 'yellow':
      return 'bg-dopamine-yellow'
    case 'red':
      return 'bg-dopamine-red'
    default:
      return 'bg-dopamine-green'
  }
})
</script>