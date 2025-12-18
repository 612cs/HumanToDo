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
        v-if="isVisible && gear"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        @click.self="handleClose"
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
            v-if="isVisible && gear"
            class="
              bg-white 
              rounded-3xl 
              shadow-dopamine-lg
              max-w-md 
              w-full
              mx-4
            "
          >
            <!-- 头部 -->
            <div class="px-6 pt-6 pb-4 border-b border-neutral-100">
              <div class="flex items-center gap-4">
                <!-- 装备图标 -->
                <div 
                  class="
                    w-16 h-16 
                    rounded-2xl 
                    flex items-center justify-center
                    text-3xl
                    border-l-4
                    relative
                  "
                  :class="typeStyles.background"
                >
                  {{ typeStyles.icon }}
                  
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
                
                <div class="flex-1">
                  <h3 class="text-xl font-bold text-neutral-900">
                    {{ gear.name }}
                  </h3>
                  <p class="text-sm font-medium mt-1" :class="typeStyles.textColor">
                    {{ typeLabel }}
                  </p>
                </div>
              </div>
            </div>

            <!-- 详情内容 -->
            <div class="p-6 space-y-6">
              <!-- 基本信息 -->
              <div class="grid grid-cols-2 gap-4">
                <div class="text-center p-4 bg-neutral-50 rounded-2xl">
                  <div class="text-2xl font-bold text-neutral-900">
                    {{ formatWeight(gear.weight_g) }}
                  </div>
                  <div class="text-sm text-neutral-600 mt-1">重量</div>
                </div>
                
                <div class="text-center p-4 bg-neutral-50 rounded-2xl">
                  <div class="text-2xl font-bold text-neutral-900">
                    {{ gear.usage_count }}
                  </div>
                  <div class="text-sm text-neutral-600 mt-1">使用次数</div>
                </div>
              </div>

              <!-- 分类信息 -->
              <div>
                <h4 class="font-semibold text-neutral-900 mb-2">分类信息</h4>
                <div class="bg-neutral-50 rounded-2xl p-4">
                  <div class="text-sm text-neutral-600">分类</div>
                  <div class="font-medium text-neutral-900 capitalize">
                    {{ getCategoryLabel(gear.category) }}
                  </div>
                </div>
              </div>

              <!-- 保养信息 -->
              <div v-if="gear.maintenance_threshold">
                <h4 class="font-semibold text-neutral-900 mb-2">保养信息</h4>
                <div class="space-y-3">
                  <div class="bg-neutral-50 rounded-2xl p-4">
                    <div class="flex justify-between items-center">
                      <div>
                        <div class="text-sm text-neutral-600">保养阈值</div>
                        <div class="font-medium text-neutral-900">
                          {{ gear.maintenance_threshold }} 次
                        </div>
                      </div>
                      <div class="text-right">
                        <div class="text-sm text-neutral-600">进度</div>
                        <div class="font-medium" :class="progressColor">
                          {{ gear.usage_count }}/{{ gear.maintenance_threshold }}
                        </div>
                      </div>
                    </div>
                    
                    <!-- 进度条 -->
                    <div class="mt-3">
                      <div class="w-full bg-neutral-200 rounded-full h-2">
                        <div 
                          class="h-2 rounded-full transition-all duration-300"
                          :class="progressBarColor"
                          :style="{ width: `${Math.min(progressPercentage, 100)}%` }"
                        ></div>
                      </div>
                    </div>
                  </div>
                  
                  <!-- 上次保养日期 -->
                  <div v-if="gear.last_maintenance_date" class="bg-neutral-50 rounded-2xl p-4">
                    <div class="text-sm text-neutral-600">上次保养日期</div>
                    <div class="font-medium text-neutral-900">
                      {{ formatDate(gear.last_maintenance_date) }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- 保养提醒 -->
              <div 
                v-if="needsMaintenance"
                class="bg-dopamine-yellow/10 border-2 border-dopamine-yellow rounded-2xl p-4"
              >
                <div class="flex items-center gap-2 text-dopamine-yellow font-semibold mb-2">
                  🔧 需要保养
                </div>
                <p class="text-sm text-neutral-700">
                  该装备已达到保养阈值，建议进行保养以确保最佳性能。
                </p>
              </div>
            </div>

            <!-- 底部按钮 -->
            <div class="px-6 pb-6">
              <div class="flex gap-3">
                <BaseButton
                  variant="secondary"
                  full-width
                  @click="handleClose"
                >
                  关闭
                </BaseButton>
                
                <BaseButton
                  v-if="gear.maintenance_threshold"
                  variant="success"
                  full-width
                  :disabled="!needsMaintenance"
                  @click="handleMaintenance"
                >
                  {{ needsMaintenance ? '执行保养' : '无需保养' }}
                </BaseButton>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useGearStore } from '../stores/useGearStore'
import type { Gear } from '../types/models'
import BaseButton from './BaseButton.vue'

interface Props {
  modelValue: boolean
  gear?: Gear | null
}

interface Emits {
  (e: 'update:modelValue', value: boolean): void
  (e: 'maintenance', gear: Gear): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const gearStore = useGearStore()
const isVisible = ref(props.modelValue)

// 监听 modelValue 变化
watch(() => props.modelValue, (newValue) => {
  isVisible.value = newValue
})

// 计算是否需要保养
const needsMaintenance = computed(() => {
  return props.gear ? gearStore.needsMaintenance(props.gear) : false
})

// 装备类型样式映射
const typeStyles = computed(() => {
  if (!props.gear) return { icon: '', background: '', textColor: '' }
  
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
  if (!props.gear) return ''
  if (props.gear.is_consumable) return '消耗品'
  if (props.gear.is_worn) return '穿戴品'
  return '基础装备'
})

// 保养进度百分比
const progressPercentage = computed(() => {
  if (!props.gear?.maintenance_threshold) return 0
  return (props.gear.usage_count / props.gear.maintenance_threshold) * 100
})

// 进度颜色
const progressColor = computed(() => {
  const percentage = progressPercentage.value
  if (percentage >= 100) return 'text-dopamine-red'
  if (percentage >= 80) return 'text-dopamine-yellow'
  return 'text-dopamine-green'
})

// 进度条颜色
const progressBarColor = computed(() => {
  const percentage = progressPercentage.value
  if (percentage >= 100) return 'bg-dopamine-red'
  if (percentage >= 80) return 'bg-dopamine-yellow'
  return 'bg-dopamine-green'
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
    month: 'long',
    day: 'numeric'
  })
}

// 获取分类标签
const getCategoryLabel = (category: string): string => {
  const categoryMap: Record<string, string> = {
    shelter: '庇护系统',
    sleep: '睡眠系统',
    cook: '炊具系统',
    clothing: '服装系统',
    navigation: '导航工具',
    safety: '安全装备',
    other: '其他'
  }
  return categoryMap[category] || category
}

// 处理关闭
const handleClose = () => {
  emit('update:modelValue', false)
}

// 处理保养
const handleMaintenance = () => {
  if (props.gear) {
    emit('maintenance', props.gear)
  }
}
</script>