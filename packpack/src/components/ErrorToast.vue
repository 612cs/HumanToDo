<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="opacity-0 translate-y-2 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition-all duration-200 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 -translate-y-2 scale-95"
    >
      <div
        v-if="isVisible"
        class="
          fixed top-4 left-1/2 transform -translate-x-1/2
          z-50
          max-w-sm w-full mx-4
        "
      >
        <div
          class="
            bg-white 
            border-l-4 border-dopamine-red
            rounded-2xl 
            p-4 
            shadow-dopamine-lg
            flex items-start gap-3
          "
          role="alert"
        >
          <!-- 错误图标 -->
          <div class="
            w-8 h-8 
            bg-dopamine-red/10 
            rounded-xl 
            flex items-center justify-center
            flex-shrink-0
          ">
            <span class="text-dopamine-red text-lg">⚠️</span>
          </div>
          
          <!-- 消息内容 -->
          <div class="flex-1 min-w-0">
            <h4 
              v-if="title" 
              class="font-semibold text-neutral-900 mb-1"
            >
              {{ title }}
            </h4>
            <p class="text-neutral-600 text-sm leading-relaxed">
              {{ message }}
            </p>
          </div>
          
          <!-- 关闭按钮 -->
          <button
            @click="handleClose"
            class="
              w-6 h-6 
              rounded-lg 
              flex items-center justify-center
              text-neutral-400
              hover:text-neutral-600
              hover:bg-neutral-100
              transition-all duration-200
              flex-shrink-0
            "
            aria-label="关闭"
          >
            <span class="text-sm">✕</span>
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'

interface Props {
  title?: string
  message: string
  duration?: number
  modelValue: boolean
}

interface Emits {
  (e: 'update:modelValue', value: boolean): void
  (e: 'close'): void
}

const props = withDefaults(defineProps<Props>(), {
  duration: 5000 // 5秒后自动关闭
})

const emit = defineEmits<Emits>()

const isVisible = ref(props.modelValue)
let autoCloseTimer: number | null = null

watch(() => props.modelValue, (newValue) => {
  isVisible.value = newValue
  
  if (newValue && props.duration > 0) {
    // 设置自动关闭定时器
    autoCloseTimer = window.setTimeout(() => {
      handleClose()
    }, props.duration)
  } else if (autoCloseTimer) {
    // 清除定时器
    clearTimeout(autoCloseTimer)
    autoCloseTimer = null
  }
})

const handleClose = () => {
  if (autoCloseTimer) {
    clearTimeout(autoCloseTimer)
    autoCloseTimer = null
  }
  
  emit('close')
  emit('update:modelValue', false)
}

// 组件卸载时清理定时器
onMounted(() => {
  return () => {
    if (autoCloseTimer) {
      clearTimeout(autoCloseTimer)
    }
  }
})
</script>