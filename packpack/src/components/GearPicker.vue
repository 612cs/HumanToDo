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
              max-w-2xl 
              w-full
              mx-4
              max-h-[90vh]
              overflow-hidden
              flex flex-col
            "
          >
            <!-- 头部 -->
            <div class="px-6 pt-6 pb-4 border-b border-neutral-100 flex-shrink-0">
              <h3 class="text-xl font-bold text-neutral-900 mb-4">
                选择装备
              </h3>
              
              <!-- 搜索框 -->
              <BaseInput
                v-model="searchQuery"
                placeholder="搜索装备..."
                class="mb-4"
              >
                <template #prefix>
                  <span class="text-lg">🔍</span>
                </template>
              </BaseInput>
              
              <!-- 分类筛选 -->
              <div class="flex gap-2 flex-wrap">
                <button
                  @click="selectedCategory = ''"
                  class="
                    px-3 py-1 
                    rounded-lg 
                    text-sm 
                    transition-all duration-300
                  "
                  :class="selectedCategory === '' 
                    ? 'bg-dopamine-purple text-white' 
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'"
                >
                  全部
                </button>
                
                <button
                  v-for="category in categories"
                  :key="category.value"
                  @click="selectedCategory = category.value"
                  class="
                    px-3 py-1 
                    rounded-lg 
                    text-sm 
                    transition-all duration-300
                  "
                  :class="selectedCategory === category.value 
                    ? 'bg-dopamine-purple text-white' 
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'"
                >
                  {{ category.label }}
                </button>
              </div>
            </div>

            <!-- 装备列表 -->
            <div class="flex-1 overflow-y-auto p-6">
              <div v-if="filteredGears.length === 0" class="text-center py-12">
                <div class="text-6xl mb-4">📦</div>
                <h3 class="text-xl font-semibold text-neutral-900 mb-2">
                  {{ searchQuery || selectedCategory ? '没有找到装备' : '装备库为空' }}
                </h3>
                <p class="text-neutral-600">
                  {{ searchQuery || selectedCategory ? '尝试调整搜索条件' : '先去装备库添加一些装备吧' }}
                </p>
              </div>
              
              <div v-else class="space-y-3">
                <div
                  v-for="gear in filteredGears"
                  :key="gear.id"
                  class="
                    flex items-center gap-4
                    p-4 
                    rounded-2xl 
                    border-2 border-neutral-200
                    hover:border-dopamine-purple
                    transition-all duration-300
                    cursor-pointer
                  "
                  @click="selectGear(gear)"
                >
                  <!-- 装备图标 -->
                  <div
                    class="
                      w-12 h-12 
                      rounded-xl 
                      flex items-center justify-center
                      text-2xl
                      flex-shrink-0
                    "
                    :class="getIconBackgroundClass(gear)"
                  >
                    {{ getGearIcon(gear) }}
                  </div>

                  <!-- 装备信息 -->
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 mb-1">
                      <h4 class="font-semibold text-neutral-900 truncate">
                        {{ gear.name }}
                      </h4>
                      <!-- 保养提醒 -->
                      <span
                        v-if="gearStore.needsMaintenance(gear)"
                        class="text-lg"
                        title="需要保养"
                      >
                        🔧
                      </span>
                    </div>
                    
                    <div class="flex items-center gap-4 text-sm text-neutral-600">
                      <span>{{ gear.weight_g }}g</span>
                      <span>{{ getCategoryLabel(gear.category) }}</span>
                      <span>使用 {{ gear.usage_count }} 次</span>
                    </div>
                  </div>

                  <!-- 选择按钮 -->
                  <div class="flex-shrink-0">
                    <div class="
                      w-8 h-8 
                      rounded-full 
                      border-2 border-dopamine-purple
                      flex items-center justify-center
                      text-dopamine-purple
                      font-bold
                    ">
                      +
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 底部按钮 -->
            <div class="px-6 pb-6 flex-shrink-0">
              <BaseButton
                variant="secondary"
                full-width
                @click="handleCancel"
              >
                取消
              </BaseButton>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>

  <!-- 数量选择对话框 -->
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
        v-if="showQuantityDialog"
        class="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50"
        @click.self="cancelQuantitySelection"
      >
        <div class="
          bg-white 
          rounded-3xl 
          shadow-dopamine-lg
          max-w-sm 
          w-full
          mx-4
          p-6
        ">
          <h3 class="text-xl font-bold text-neutral-900 mb-4">
            选择数量
          </h3>
          
          <div v-if="selectedGear" class="mb-6">
            <div class="flex items-center gap-3 mb-4">
              <div
                class="
                  w-12 h-12 
                  rounded-xl 
                  flex items-center justify-center
                  text-2xl
                "
                :class="getIconBackgroundClass(selectedGear)"
              >
                {{ getGearIcon(selectedGear) }}
              </div>
              <div>
                <h4 class="font-semibold text-neutral-900">
                  {{ selectedGear.name }}
                </h4>
                <p class="text-sm text-neutral-600">
                  {{ selectedGear.weight_g }}g
                </p>
              </div>
            </div>
            
            <BaseInput
              v-model="selectedQuantity"
              type="number"
              label="数量"
              :min="1"
              :max="99"
              required
            />
          </div>
          
          <div class="flex gap-3">
            <BaseButton
              variant="secondary"
              full-width
              @click="cancelQuantitySelection"
            >
              取消
            </BaseButton>
            
            <BaseButton
              variant="primary"
              full-width
              @click="confirmAddGear"
            >
              添加
            </BaseButton>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useGearStore } from '../stores/useGearStore'
import BaseInput from './BaseInput.vue'
import BaseButton from './BaseButton.vue'
import type { Gear } from '../types/models'

interface Props {
  modelValue: boolean
  kitId: string
}

interface Emits {
  (e: 'update:modelValue', value: boolean): void
  (e: 'addGear', gearId: string, quantity: number): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const gearStore = useGearStore()

// 状态
const isVisible = ref(props.modelValue)
const searchQuery = ref('')
const selectedCategory = ref('')
const showQuantityDialog = ref(false)
const selectedGear = ref<Gear | null>(null)
const selectedQuantity = ref(1)

// 分类选项
const categories = [
  { value: 'shelter', label: '庇护系统' },
  { value: 'sleep', label: '睡眠系统' },
  { value: 'cook', label: '炊具系统' },
  { value: 'clothing', label: '服装系统' },
  { value: 'navigation', label: '导航工具' },
  { value: 'safety', label: '安全装备' },
  { value: 'other', label: '其他' },
]

// 筛选后的装备
const filteredGears = computed(() => {
  let gears = gearStore.gears

  // 按搜索关键词筛选
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    gears = gears.filter(gear => 
      gear.name.toLowerCase().includes(query) ||
      gear.category.toLowerCase().includes(query)
    )
  }

  // 按分类筛选
  if (selectedCategory.value) {
    gears = gears.filter(gear => gear.category === selectedCategory.value)
  }

  return gears
})

// 监听 modelValue 变化
watch(() => props.modelValue, (newValue) => {
  isVisible.value = newValue
  if (newValue) {
    resetState()
  }
})

// 重置状态
const resetState = () => {
  searchQuery.value = ''
  selectedCategory.value = ''
  showQuantityDialog.value = false
  selectedGear.value = null
  selectedQuantity.value = 1
}

// 获取装备图标
const getGearIcon = (gear: Gear): string => {
  if (gear.is_consumable) return '🍎'
  if (gear.is_worn) return '👕'
  return '🎒'
}

// 获取图标背景颜色
const getIconBackgroundClass = (gear: Gear): string => {
  if (gear.is_consumable) return 'bg-dopamine-yellow/10'
  if (gear.is_worn) return 'bg-dopamine-pink/10'
  return 'bg-dopamine-blue/10'
}

// 获取分类标签
const getCategoryLabel = (category: string): string => {
  const categoryItem = categories.find(c => c.value === category)
  return categoryItem?.label || category
}

// 选择装备
const selectGear = (gear: Gear) => {
  selectedGear.value = gear
  selectedQuantity.value = 1
  showQuantityDialog.value = true
}

// 确认添加装备
const confirmAddGear = () => {
  if (!selectedGear.value) return
  
  emit('addGear', selectedGear.value.id, selectedQuantity.value)
  showQuantityDialog.value = false
  emit('update:modelValue', false)
}

// 取消数量选择
const cancelQuantitySelection = () => {
  showQuantityDialog.value = false
  selectedGear.value = null
  selectedQuantity.value = 1
}

// 取消选择
const handleCancel = () => {
  emit('update:modelValue', false)
}
</script>