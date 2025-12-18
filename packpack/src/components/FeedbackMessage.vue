<template>
  <div 
    class="
      px-4 py-3 
      rounded-2xl 
      text-center 
      font-medium
      transition-all duration-300
    "
    :class="messageClasses"
  >
    {{ message }}
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  message: string
  colorZone: 'green' | 'yellow' | 'red'
}

const props = defineProps<Props>()

// 根据颜色区域计算消息样式类
const messageClasses = computed(() => {
  switch (props.colorZone) {
    case 'green':
      return 'bg-dopamine-green/10 text-dopamine-green border border-dopamine-green/20'
    case 'yellow':
      return 'bg-dopamine-yellow/10 text-dopamine-yellow border border-dopamine-yellow/20'
    case 'red':
      return 'bg-dopamine-red/10 text-dopamine-red border border-dopamine-red/20'
    default:
      return 'bg-dopamine-green/10 text-dopamine-green border border-dopamine-green/20'
  }
})
</script>