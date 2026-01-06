<template>
  <div class="w-full">
    <!-- 标签 -->
    <label 
      v-if="label" 
      :for="inputId"
      class="block text-sm font-medium text-neutral-900 mb-2"
    >
      {{ label }}
      <span v-if="required" class="text-dopamine-red ml-1">*</span>
    </label>
    
    <!-- 输入框容器 -->
    <div class="relative">
      <!-- 前缀图标 -->
      <div 
        v-if="$slots.prefix" 
        class="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400"
      >
        <slot name="prefix"></slot>
      </div>
      
      <!-- 输入框 -->
      <input
        :id="inputId"
        :type="type"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :min="min"
        :max="max"
        :step="step"
        :value="modelValue"
        @input="handleInput"
        @blur="handleBlur"
        @focus="handleFocus"
        class="
          w-full
          px-4 py-3
          min-h-[44px]
          bg-neutral-100
          border-2 border-transparent
          rounded-xl
          focus:border-dopamine-purple
          focus:bg-white
          focus:outline-none
          transition-all duration-300
          text-neutral-900
          placeholder-neutral-400
          disabled:opacity-50 disabled:cursor-not-allowed
          touch-target
          selectable-text
        "
        :class="{
          'pl-10': $slots.prefix,
          'pr-10': $slots.suffix,
          'border-dopamine-red bg-dopamine-red/5': error
        }"
      />
      
      <!-- 后缀图标 -->
      <div 
        v-if="$slots.suffix" 
        class="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-400"
      >
        <slot name="suffix"></slot>
      </div>
    </div>
    
    <!-- 错误消息 -->
    <p 
      v-if="error" 
      class="mt-2 text-sm text-dopamine-red"
    >
      {{ error }}
    </p>
    
    <!-- 帮助文本 -->
    <p 
      v-else-if="help" 
      class="mt-2 text-sm text-neutral-600"
    >
      {{ help }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  modelValue: string | number
  type?: 'text' | 'number' | 'email' | 'password' | 'search'
  label?: string
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  error?: string
  help?: string
  min?: number
  max?: number
  step?: number
}

interface Emits {
  (e: 'update:modelValue', value: string | number): void
  (e: 'blur', event: FocusEvent): void
  (e: 'focus', event: FocusEvent): void
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  disabled: false,
  readonly: false,
  required: false
})

const emit = defineEmits<Emits>()

// 生成唯一的输入框ID
const inputId = computed(() => {
  return `input-${Math.random().toString(36).substr(2, 9)}`
})

const handleInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  let value: string | number = target.value
  
  // 如果是数字类型，转换为数字
  if (props.type === 'number' && value !== '') {
    value = parseFloat(value)
  }
  
  emit('update:modelValue', value)
}

const handleBlur = (event: FocusEvent) => {
  emit('blur', event)
}

const handleFocus = (event: FocusEvent) => {
  emit('focus', event)
}
</script>