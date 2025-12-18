<template>
  <div class="flex items-center justify-center" :class="containerClass">
    <div class="relative">
      <!-- 主要旋转圆环 -->
      <div 
        class="
          border-4 border-dopamine-purple/30
          border-t-dopamine-purple
          rounded-full
          animate-spin
        "
        :class="spinnerSizeClass"
      ></div>
      
      <!-- 内部装饰点 -->
      <div 
        class="
          absolute top-1/2 left-1/2 
          transform -translate-x-1/2 -translate-y-1/2
          bg-dopamine-purple/20
          rounded-full
        "
        :class="dotSizeClass"
      ></div>
    </div>
    
    <!-- 可选的加载文字 -->
    <p 
      v-if="text" 
      class="ml-3 text-neutral-600 font-medium"
      :class="textSizeClass"
    >
      {{ text }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  size?: 'sm' | 'md' | 'lg'
  text?: string
  fullHeight?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  fullHeight: false
})

const containerClass = computed(() => {
  return props.fullHeight ? 'min-h-[200px]' : 'p-4'
})

const spinnerSizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'w-6 h-6'
    case 'lg':
      return 'w-16 h-16'
    default:
      return 'w-12 h-12'
  }
})

const dotSizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'w-1 h-1'
    case 'lg':
      return 'w-3 h-3'
    default:
      return 'w-2 h-2'
  }
})

const textSizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'text-sm'
    case 'lg':
      return 'text-lg'
    default:
      return 'text-base'
  }
})
</script>