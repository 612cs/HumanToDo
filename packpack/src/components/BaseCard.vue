<template>
  <div
    class="
      bg-white 
      rounded-3xl 
      shadow-lg
      border-2 border-transparent
      transition-all duration-300
    "
    :class="cardClasses"
  >
    <!-- 卡片头部 -->
    <div 
      v-if="$slots.header || title"
      class="px-6 pt-6"
      :class="{ 'pb-4': !$slots.default }"
    >
      <slot name="header">
        <h3 
          v-if="title"
          class="text-xl font-bold text-neutral-900"
        >
          {{ title }}
        </h3>
      </slot>
    </div>
    
    <!-- 卡片内容 -->
    <div 
      v-if="$slots.default"
      class="px-6"
      :class="{
        'pt-6': !$slots.header && !title,
        'pb-6': !$slots.footer
      }"
    >
      <slot></slot>
    </div>
    
    <!-- 卡片底部 -->
    <div 
      v-if="$slots.footer"
      class="px-6 pb-6"
      :class="{ 'pt-4': $slots.default || $slots.header || title }"
    >
      <slot name="footer"></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  title?: string
  hoverable?: boolean
  clickable?: boolean
  variant?: 'default' | 'bordered' | 'elevated'
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const props = withDefaults(defineProps<Props>(), {
  hoverable: false,
  clickable: false,
  variant: 'default',
  padding: 'md'
})

const cardClasses = computed(() => {
  const classes = []
  
  // 悬停效果
  if (props.hoverable) {
    classes.push('hover:border-dopamine-purple', 'hover:shadow-dopamine')
  }
  
  // 可点击效果
  if (props.clickable) {
    classes.push('cursor-pointer', 'active:scale-98')
  }
  
  // 变体样式
  switch (props.variant) {
    case 'bordered':
      classes.push('border-neutral-200')
      break
    case 'elevated':
      classes.push('shadow-dopamine-lg')
      break
  }
  
  return classes.join(' ')
})
</script>