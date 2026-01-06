<template>
  <div class="container mx-auto px-4 py-6 space-y-6 max-w-full overflow-x-hidden">
    <!-- 页面标题 -->
    <div class="text-center">
      <h1 class="text-3xl font-bold text-neutral-900 mb-2">
        📊 我的背包
      </h1>
      <p class="text-neutral-600">
        科学打包，轻松出行
      </p>
    </div>

    <!-- 当前清单信息 -->
    <BaseCard v-if="currentKit" class="text-center">
      <template #header>
        <div class="flex items-center justify-between">
          <h2 class="text-xl font-bold text-neutral-900">
            {{ currentKit.name }}
          </h2>
          <div class="text-sm text-neutral-600">
            {{ getBackpackStrategyName(currentKit.backpack_type) }}
          </div>
        </div>
      </template>

      <!-- 背包策略信息 -->
      <div class="mb-6 p-4 bg-neutral-50 rounded-2xl">
        <div class="text-sm text-neutral-600 mb-1">当前背包策略</div>
        <div class="font-semibold text-neutral-900">
          {{ getBackpackStrategyInfo(currentKit.backpack_type) }}
        </div>
      </div>

      <!-- 重量显示 -->
      <div class="mb-6">
        <WeightDisplay 
          :total-weight="metrics.totalWeight"
          :base-weight="metrics.baseWeight"
        />
      </div>

      <!-- 负重进度条 -->
      <div class="mb-6">
        <div class="text-sm text-neutral-600 mb-3">负重率</div>
        <LoadProgressBar 
          :load-ratio="metrics.loadRatio"
          :color-zone="metrics.colorZone"
        />
      </div>

      <!-- 情绪化反馈 -->
      <FeedbackMessage 
        :message="metrics.warningMessage"
        :color-zone="metrics.colorZone"
      />

      <template #footer>
        <div class="flex gap-3 justify-center">
          <BaseButton variant="primary" @click="$emit('viewKit')">
            查看清单
          </BaseButton>
          <BaseButton variant="secondary" @click="$emit('addGear')">
            添加装备
          </BaseButton>
        </div>
      </template>
    </BaseCard>

    <!-- 无清单状态 -->
    <BaseCard v-else class="text-center">
      <div class="py-12">
        <div class="text-6xl mb-4">🎒</div>
        <h2 class="text-xl font-bold text-neutral-900 mb-2">
          还没有清单
        </h2>
        <p class="text-neutral-600 mb-6">
          创建你的第一个打包清单，开始轻量化之旅
        </p>
        
        <!-- 背包策略选择器 -->
        <div class="max-w-md mx-auto mb-6">
          <BackpackSelector 
            :selected-strategy="selectedBackpackType"
            @update:selected-strategy="selectedBackpackType = $event"
          />
        </div>

        <BaseButton 
          variant="primary" 
          :disabled="!selectedBackpackType"
          @click="createNewKit"
        >
          创建清单
        </BaseButton>
      </div>
    </BaseCard>

    <!-- 快速统计 -->
    <div class="grid grid-cols-2 gap-4">
      <BaseCard class="text-center">
        <div class="text-2xl font-bold text-dopamine-blue">
          {{ totalGearCount }}
        </div>
        <div class="text-sm text-neutral-600 mt-1">
          装备总数
        </div>
      </BaseCard>
      
      <BaseCard class="text-center">
        <div class="text-2xl font-bold text-dopamine-purple">
          {{ totalKitCount }}
        </div>
        <div class="text-sm text-neutral-600 mt-1">
          清单总数
        </div>
      </BaseCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useWeightStore } from '../stores/useWeightStore'
import { useKitStore } from '../stores/useKitStore'
import { useGearStore } from '../stores/useGearStore'
import { BACKPACK_STRATEGIES } from '../types/models'
import WeightDisplay from './WeightDisplay.vue'
import LoadProgressBar from './LoadProgressBar.vue'
import FeedbackMessage from './FeedbackMessage.vue'
import BackpackSelector from './BackpackSelector.vue'
import { BaseCard, BaseButton } from './index'

interface Emits {
  (e: 'viewKit'): void
  (e: 'addGear'): void
  (e: 'createKit', name: string, backpackType: number): void
}

const emit = defineEmits<Emits>()

// Stores
const weightStore = useWeightStore()
const kitStore = useKitStore()
const gearStore = useGearStore()

// 响应式数据
const selectedBackpackType = ref<number | null>(null)

// 计算属性
const metrics = computed(() => weightStore.metrics)
const currentKit = computed(() => kitStore.currentKit)
const totalGearCount = computed(() => gearStore.gears.length)
const totalKitCount = computed(() => kitStore.kits.length)

// 获取背包策略名称
function getBackpackStrategyName(backpackType: number): string {
  const strategy = BACKPACK_STRATEGIES.find(s => s.id === backpackType)
  return strategy?.name || '未知'
}

// 获取背包策略详细信息
function getBackpackStrategyInfo(backpackType: number): string {
  const strategy = BACKPACK_STRATEGIES.find(s => s.id === backpackType)
  if (!strategy) return '未知策略'
  return `${strategy.name} (${strategy.capacity_l}L, 建议负重: ${strategy.weight_limit_kg}kg)`
}

// 创建新清单
async function createNewKit() {
  if (!selectedBackpackType.value) return
  
  const kitName = `清单 ${new Date().toLocaleDateString()}`
  emit('createKit', kitName, selectedBackpackType.value)
}
</script>