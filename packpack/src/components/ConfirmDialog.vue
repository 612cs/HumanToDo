<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-all duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isVisible"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        @click.self="handleCancel"
      >
        <Transition
          enter-active-class="transition-all duration-300 ease-out"
          enter-from-class="opacity-0 scale-95 translate-y-4"
          enter-to-class="opacity-100 scale-100 translate-y-0"
          leave-active-class="transition-all duration-200 ease-in"
          leave-from-class="opacity-100 scale-100 translate-y-0"
          leave-to-class="opacity-0 scale-95 -translate-y-4"
        >
          <div
            v-if="isVisible"
            class="
              bg-white 
              rounded-3xl 
              p-6 
              shadow-dopamine-lg
              max-w-sm 
              w-full
              mx-4
            "
          >
            <!-- 标题 -->
            <h3 class="text-xl font-bold text-neutral-900 mb-4 text-center">
              {{ title }}
            </h3>
            
            <!-- 消息 -->
            <p class="text-neutral-600 mb-6 text-center leading-relaxed">
              {{ message }}
            </p>
            
            <!-- 按钮组 -->
            <div class="flex gap-3">
              <button
                @click="handleCancel"
                class="
                  flex-1
                  px-6 py-3 
                  bg-white 
                  text-neutral-600
                  border-2 border-neutral-200
                  rounded-2xl 
                  font-semibold
                  active:scale-95
                  transition-all duration-300
                  hover:border-neutral-300
                "
              >
                {{ cancelText }}
              </button>
              
              <button
                @click="handleConfirm"
                class="
                  flex-1
                  px-6 py-3 
                  bg-dopamine-red 
                  text-white 
                  rounded-2xl 
                  font-semibold
                  shadow-dopamine
                  active:scale-95
                  transition-all duration-300
                  hover:shadow-dopamine-lg
                "
              >
                {{ confirmText }}
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

interface Props {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  modelValue: boolean
}

interface Emits {
  (e: 'update:modelValue', value: boolean): void
  (e: 'confirm'): void
  (e: 'cancel'): void
}

const props = withDefaults(defineProps<Props>(), {
  confirmText: '确认',
  cancelText: '取消'
})

const emit = defineEmits<Emits>()

const isVisible = ref(props.modelValue)

watch(() => props.modelValue, (newValue) => {
  isVisible.value = newValue
})

const handleConfirm = () => {
  emit('confirm')
  emit('update:modelValue', false)
}

const handleCancel = () => {
  emit('cancel')
  emit('update:modelValue', false)
}
</script>