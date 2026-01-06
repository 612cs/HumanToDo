<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    class="
      px-6 py-3 
      min-h-[44px]
      rounded-2xl 
      font-semibold
      active:scale-95
      transition-all duration-300
      disabled:opacity-50 disabled:cursor-not-allowed
      flex items-center justify-center gap-2
      touch-target
      gpu-accelerated
    "
    :class="buttonClasses"
  >
    <!-- 加载状态 -->
    <span 
      v-if="loading" 
      class="
        w-4 h-4 
        border-2 border-current border-t-transparent
        rounded-full
        animate-spin
      "
    ></span>
    
    <!-- 按钮内容 -->
    <slot></slot>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  variant?: 'primary' | 'secondary' | 'danger' | 'success'
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  fullWidth?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  type: 'button',
  disabled: false,
  loading: false,
  fullWidth: false
})

const buttonClasses = computed(() => {
  const classes = []
  
  // 宽度
  if (props.fullWidth) {
    classes.push('w-full')
  }
  
  // 变体样式
  switch (props.variant) {
    case 'primary':
      classes.push(
        'bg-dopamine-purple',
        'text-white',
        'shadow-dopamine',
        'hover:shadow-dopamine-lg'
      )
      break
    case 'secondary':
      classes.push(
        'bg-white',
        'text-dopamine-purple',
        'border-2 border-dopamine-purple',
        'hover:bg-dopamine-purple/5'
      )
      break
    case 'danger':
      classes.push(
        'bg-dopamine-red',
        'text-white',
        'shadow-dopamine',
        'hover:shadow-dopamine-lg'
      )
      break
    case 'success':
      classes.push(
        'bg-dopamine-green',
        'text-white',
        'shadow-dopamine',
        'hover:shadow-dopamine-lg'
      )
      break
  }
  
  return classes.join(' ')
})
</script>