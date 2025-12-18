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
              shadow-dopamine-lg
              max-w-md 
              w-full
              mx-4
              max-h-[90vh]
              overflow-y-auto
            "
          >
            <!-- 头部 -->
            <div class="px-6 pt-6 pb-4 border-b border-neutral-100">
              <h3 class="text-xl font-bold text-neutral-900">
                {{ isEditing ? '编辑装备' : '添加装备' }}
              </h3>
            </div>

            <!-- 表单内容 -->
            <form @submit.prevent="handleSubmit" class="p-6 space-y-6">
              <!-- 装备名称 -->
              <BaseInput
                v-model="formData.name"
                label="装备名称"
                placeholder="请输入装备名称"
                required
                :error="errors.name"
              />

              <!-- 重量 -->
              <BaseInput
                v-model="formData.weight_g"
                type="number"
                label="重量 (克)"
                placeholder="请输入重量"
                :min="1"
                :max="50000"
                required
                :error="errors.weight_g"
              />

              <!-- 分类 -->
              <div>
                <label class="block text-sm font-medium text-neutral-900 mb-2">
                  分类 <span class="text-dopamine-red ml-1">*</span>
                </label>
                <select
                  v-model="formData.category"
                  class="
                    w-full
                    px-4 py-3
                    bg-neutral-100
                    border-2 border-transparent
                    rounded-xl
                    focus:border-dopamine-purple
                    focus:bg-white
                    focus:outline-none
                    transition-all duration-300
                    text-neutral-900
                  "
                  :class="{ 'border-dopamine-red bg-dopamine-red/5': errors.category }"
                >
                  <option value="">请选择分类</option>
                  <option value="shelter">庇护系统</option>
                  <option value="sleep">睡眠系统</option>
                  <option value="cook">炊具系统</option>
                  <option value="clothing">服装系统</option>
                  <option value="navigation">导航工具</option>
                  <option value="safety">安全装备</option>
                  <option value="other">其他</option>
                </select>
                <p v-if="errors.category" class="mt-2 text-sm text-dopamine-red">
                  {{ errors.category }}
                </p>
              </div>

              <!-- 装备类型 -->
              <div>
                <label class="block text-sm font-medium text-neutral-900 mb-3">
                  装备类型 <span class="text-dopamine-red ml-1">*</span>
                </label>
                <div class="space-y-3">
                  <label class="flex items-center gap-3 cursor-pointer">
                    <input
                      v-model="gearType"
                      type="radio"
                      value="base"
                      class="w-5 h-5 text-dopamine-blue focus:ring-dopamine-blue"
                    />
                    <div class="flex items-center gap-2">
                      <span class="text-2xl">🎒</span>
                      <div>
                        <div class="font-medium text-neutral-900">基础装备</div>
                        <div class="text-sm text-neutral-600">计入基础重量的核心装备</div>
                      </div>
                    </div>
                  </label>
                  
                  <label class="flex items-center gap-3 cursor-pointer">
                    <input
                      v-model="gearType"
                      type="radio"
                      value="consumable"
                      class="w-5 h-5 text-dopamine-yellow focus:ring-dopamine-yellow"
                    />
                    <div class="flex items-center gap-2">
                      <span class="text-2xl">🍎</span>
                      <div>
                        <div class="font-medium text-neutral-900">消耗品</div>
                        <div class="text-sm text-neutral-600">食物、水、燃料等消耗性物品</div>
                      </div>
                    </div>
                  </label>
                  
                  <label class="flex items-center gap-3 cursor-pointer">
                    <input
                      v-model="gearType"
                      type="radio"
                      value="worn"
                      class="w-5 h-5 text-dopamine-pink focus:ring-dopamine-pink"
                    />
                    <div class="flex items-center gap-2">
                      <span class="text-2xl">👕</span>
                      <div>
                        <div class="font-medium text-neutral-900">穿戴品</div>
                        <div class="text-sm text-neutral-600">穿在身上的衣物和装备</div>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              <!-- 保养设置 -->
              <div class="space-y-4">
                <div class="flex items-center gap-3">
                  <input
                    v-model="enableMaintenance"
                    type="checkbox"
                    class="w-5 h-5 text-dopamine-purple focus:ring-dopamine-purple rounded"
                  />
                  <label class="font-medium text-neutral-900">
                    启用保养提醒
                  </label>
                </div>
                
                <BaseInput
                  v-if="enableMaintenance"
                  v-model="maintenanceThresholdInput"
                  type="number"
                  label="保养阈值 (使用次数)"
                  placeholder="达到此使用次数时提醒保养"
                  :min="1"
                  :max="1000"
                  help="当装备使用次数达到此值时，会显示保养提醒"
                />
              </div>

              <!-- 按钮组 -->
              <div class="flex gap-3 pt-4">
                <BaseButton
                  type="button"
                  variant="secondary"
                  full-width
                  @click="handleCancel"
                >
                  取消
                </BaseButton>
                
                <BaseButton
                  type="submit"
                  variant="primary"
                  full-width
                  :loading="saving"
                >
                  {{ isEditing ? '保存' : '添加' }}
                </BaseButton>
              </div>
            </form>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, reactive } from 'vue'
import type { Gear } from '../types/models'
import BaseInput from './BaseInput.vue'
import BaseButton from './BaseButton.vue'

interface Props {
  modelValue: boolean
  gear?: Gear | null
}

interface Emits {
  (e: 'update:modelValue', value: boolean): void
  (e: 'save', gear: Omit<Gear, 'id'>): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const isVisible = ref(props.modelValue)
const saving = ref(false)
const enableMaintenance = ref(false)

// 表单数据
const formData = reactive({
  name: '',
  weight_g: 0,
  category: '',
  maintenance_threshold: null as number | null,
})

// 装备类型（单选）
const gearType = ref<'base' | 'consumable' | 'worn'>('base')

// 表单验证错误
const errors = reactive({
  name: '',
  weight_g: '',
  category: '',
})

// 是否为编辑模式
const isEditing = computed(() => !!props.gear)

// 保养阈值输入（处理 null 值）
const maintenanceThresholdInput = computed({
  get: () => formData.maintenance_threshold || 0,
  set: (value: string | number) => {
    formData.maintenance_threshold = Number(value) || null
  }
})

// 监听 modelValue 变化
watch(() => props.modelValue, (newValue) => {
  isVisible.value = newValue
  if (newValue) {
    resetForm()
    if (props.gear) {
      loadGearData(props.gear)
    }
  }
})

// 监听保养开关
watch(enableMaintenance, (enabled) => {
  if (!enabled) {
    formData.maintenance_threshold = null
  }
})

// 重置表单
const resetForm = () => {
  formData.name = ''
  formData.weight_g = 0
  formData.category = ''
  formData.maintenance_threshold = null
  gearType.value = 'base'
  enableMaintenance.value = false
  clearErrors()
}

// 加载装备数据（编辑模式）
const loadGearData = (gear: Gear) => {
  formData.name = gear.name
  formData.weight_g = gear.weight_g
  formData.category = gear.category
  formData.maintenance_threshold = gear.maintenance_threshold
  
  // 设置装备类型
  if (gear.is_consumable) {
    gearType.value = 'consumable'
  } else if (gear.is_worn) {
    gearType.value = 'worn'
  } else {
    gearType.value = 'base'
  }
  
  // 设置保养开关
  enableMaintenance.value = !!gear.maintenance_threshold
}

// 清除错误
const clearErrors = () => {
  errors.name = ''
  errors.weight_g = ''
  errors.category = ''
}

// 验证表单
const validateForm = (): boolean => {
  clearErrors()
  let isValid = true

  if (!formData.name.trim()) {
    errors.name = '请输入装备名称'
    isValid = false
  }

  if (!formData.weight_g || formData.weight_g <= 0) {
    errors.weight_g = '请输入有效的重量'
    isValid = false
  }

  if (!formData.category) {
    errors.category = '请选择分类'
    isValid = false
  }

  return isValid
}

// 处理提交
const handleSubmit = async () => {
  if (!validateForm()) return

  saving.value = true
  
  try {
    const gearData: Omit<Gear, 'id'> = {
      name: formData.name.trim(),
      weight_g: Number(formData.weight_g),
      category: formData.category,
      is_consumable: gearType.value === 'consumable',
      is_worn: gearType.value === 'worn',
      usage_count: props.gear?.usage_count || 0,
      maintenance_threshold: enableMaintenance.value ? Number(formData.maintenance_threshold) : null,
      last_maintenance_date: props.gear?.last_maintenance_date || null,
    }

    emit('save', gearData)
  } catch (error) {
    console.error('Form submission error:', error)
  } finally {
    saving.value = false
  }
}

// 处理取消
const handleCancel = () => {
  emit('update:modelValue', false)
}
</script>