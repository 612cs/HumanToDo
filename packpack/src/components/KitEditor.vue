<template>
  <div class="container mx-auto px-4 py-6 max-w-4xl overflow-x-hidden mobile-optimized">
    <!-- 头部 -->
    <div class="mb-6">
      <h1 class="text-3xl font-bold text-neutral-900 mb-2">
        {{ currentKit ? currentKit.name : '创建清单' }}
      </h1>
      <p class="text-neutral-600">
        {{ currentKit ? '管理你的装备清单' : '为你的行程创建新的打包清单' }}
      </p>
    </div>

    <!-- 创建清单表单 -->
    <BaseCard v-if="!currentKit" class="mb-6">
      <form @submit.prevent="handleCreateKit" class="space-y-6">
        <BaseInput
          v-model="newKitName"
          label="清单名称"
          placeholder="例如：周末武功山"
          required
          :error="kitNameError"
        />

        <BackpackSelector
          :selected-strategy="selectedBackpackType"
          @update:selected-strategy="selectedBackpackType = $event"
        />

        <BaseButton
          type="submit"
          variant="primary"
          full-width
          :loading="creating"
        >
          创建清单
        </BaseButton>
      </form>
    </BaseCard>

    <!-- 清单编辑器 -->
    <div v-else class="space-y-6">
      <!-- 背包策略选择 -->
      <BaseCard>
        <BackpackSelector
          :selected-strategy="currentKit.backpack_type"
          @update:selected-strategy="handleBackpackChange"
        />
      </BaseCard>

      <!-- 重量显示 -->
      <BaseCard>
        <div class="grid grid-cols-2 gap-4">
          <div class="text-center">
            <div class="text-sm text-neutral-600 mb-1">总重量</div>
            <div class="text-2xl font-bold text-dopamine-purple">
              {{ formatWeight(metrics.totalWeight) }}
            </div>
          </div>
          <div class="text-center">
            <div class="text-sm text-neutral-600 mb-1">基础重量</div>
            <div class="text-2xl font-bold text-dopamine-blue">
              {{ formatWeight(metrics.baseWeight) }}
            </div>
          </div>
        </div>
      </BaseCard>

      <!-- 操作按钮 -->
      <div class="flex flex-col sm:flex-row gap-3">
        <BaseButton
          variant="primary"
          full-width
          @click="showGearPicker = true"
        >
          <span class="text-xl mr-2">➕</span>
          从装备库添加
        </BaseButton>
        
        <BaseButton
          variant="secondary"
          full-width
          @click="showNewGearForm = true"
        >
          <span class="text-xl mr-2">✨</span>
          创建新装备
        </BaseButton>
      </div>

      <!-- 清单物品列表 -->
      <BaseCard v-if="currentKit.items.length > 0">
        <template #header>
          <h3 class="text-xl font-bold text-neutral-900">
            清单物品 ({{ currentKit.items.length }})
          </h3>
        </template>
        
        <KitItemList
          :kit-id="currentKit.id"
          :items="currentKit.items"
          @remove-item="handleRemoveItem"
        />
      </BaseCard>

      <!-- 空状态 -->
      <BaseCard v-else>
        <div class="text-center py-12">
          <div class="text-6xl mb-4">🎒</div>
          <h3 class="text-xl font-semibold text-neutral-900 mb-2">
            清单还是空的
          </h3>
          <p class="text-neutral-600 mb-6">
            开始添加装备来组织你的行程吧！
          </p>
        </div>
      </BaseCard>

      <!-- 删除清单按钮 -->
      <div class="pt-6 border-t border-neutral-200">
        <BaseButton
          variant="danger"
          full-width
          @click="handleDeleteKit"
        >
          删除清单
        </BaseButton>
      </div>
    </div>

    <!-- 装备选择器弹窗 -->
    <GearPicker
      v-model="showGearPicker"
      :kit-id="currentKit?.id || ''"
      @add-gear="handleAddGear"
    />

    <!-- 新建装备表单 -->
    <GearForm
      v-model="showNewGearForm"
      @save="handleCreateGear"
    />

    <!-- 确认删除对话框 -->
    <ConfirmDialog
      v-model="showDeleteConfirm"
      title="删除清单"
      :message="`确定要删除清单「${currentKit?.name}」吗？此操作无法撤销。`"
      @confirm="confirmDeleteKit"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useKitStore } from '../stores/useKitStore'
import { useGearStore } from '../stores/useGearStore'
import { useWeightStore } from '../stores/useWeightStore'
import BaseCard from './BaseCard.vue'
import BaseInput from './BaseInput.vue'
import BaseButton from './BaseButton.vue'
import BackpackSelector from './BackpackSelector.vue'
import KitItemList from './KitItemList.vue'
import GearPicker from './GearPicker.vue'
import GearForm from './GearForm.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import type { Gear } from '../types/models'

const kitStore = useKitStore()
const gearStore = useGearStore()
const weightStore = useWeightStore()

// 状态
const newKitName = ref('')
const selectedBackpackType = ref<number | null>(2) // 默认中型包
const kitNameError = ref('')
const creating = ref(false)
const showGearPicker = ref(false)
const showNewGearForm = ref(false)
const showDeleteConfirm = ref(false)

// 计算属性
const currentKit = computed(() => kitStore.currentKit)
const metrics = computed(() => weightStore.metrics)

// 格式化重量
const formatWeight = (kg: number): string => {
  return `${kg.toFixed(2)} kg`
}

// 创建清单
const handleCreateKit = async () => {
  kitNameError.value = ''
  
  if (!newKitName.value.trim()) {
    kitNameError.value = '请输入清单名称'
    return
  }
  
  if (!selectedBackpackType.value) {
    kitNameError.value = '请选择背包策略'
    return
  }
  
  creating.value = true
  
  try {
    const kit = await kitStore.createKit(
      newKitName.value.trim(),
      selectedBackpackType.value
    )
    kitStore.currentKit = kit
    newKitName.value = ''
  } catch (error) {
    console.error('Failed to create kit:', error)
    kitNameError.value = '创建清单失败，请重试'
  } finally {
    creating.value = false
  }
}

// 更改背包策略
const handleBackpackChange = async (strategyId: number) => {
  if (!currentKit.value) return
  
  try {
    await kitStore.updateKit(currentKit.value.id, {
      backpack_type: strategyId
    })
  } catch (error) {
    console.error('Failed to update backpack type:', error)
  }
}

// 从装备库添加装备
const handleAddGear = async (gearId: string, quantity: number) => {
  if (!currentKit.value) return
  
  try {
    await kitStore.addItemToKit(currentKit.value.id, gearId, quantity)
  } catch (error) {
    console.error('Failed to add gear to kit:', error)
  }
}

// 创建新装备并添加到清单
const handleCreateGear = async (gearData: Omit<Gear, 'id'>) => {
  try {
    // 创建装备
    const newGear = await gearStore.addGear(gearData)
    
    // 如果有当前清单，添加到清单
    if (currentKit.value) {
      await kitStore.addItemToKit(currentKit.value.id, newGear.id, 1)
    }
    
    showNewGearForm.value = false
  } catch (error) {
    console.error('Failed to create gear:', error)
  }
}

// 移除物品
const handleRemoveItem = async (gearId: string) => {
  if (!currentKit.value) return
  
  try {
    await kitStore.removeItemFromKit(currentKit.value.id, gearId)
  } catch (error) {
    console.error('Failed to remove item:', error)
  }
}

// 删除清单
const handleDeleteKit = () => {
  showDeleteConfirm.value = true
}

const confirmDeleteKit = async () => {
  if (!currentKit.value) return
  
  try {
    await kitStore.deleteKit(currentKit.value.id)
    showDeleteConfirm.value = false
  } catch (error) {
    console.error('Failed to delete kit:', error)
  }
}

// 初始化
onMounted(async () => {
  await kitStore.loadKits()
  await gearStore.loadGears()
})
</script>
