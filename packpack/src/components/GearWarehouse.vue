<template>
  <div class="container mx-auto px-4 py-6 max-w-4xl overflow-x-hidden mobile-optimized">
    <!-- 头部 -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <h1 class="text-2xl font-bold text-neutral-900 flex items-center gap-2">
        🎒 装备库
      </h1>
      <BaseButton 
        variant="primary" 
        @click="showAddForm = true"
        class="w-full sm:w-auto"
      >
        + 添加装备
      </BaseButton>
    </div>

    <!-- 搜索框 -->
    <div class="mb-6">
      <BaseInput
        v-model="searchQuery"
        type="search"
        placeholder="搜索装备..."
        class="w-full sm:max-w-md"
      >
        <template #prefix>
          🔍
        </template>
      </BaseInput>
    </div>

    <!-- 装备列表 -->
    <GearList 
      :gears="filteredGears"
      @edit="handleEdit"
      @delete="handleDelete"
      @view-detail="handleViewDetail"
    />

    <!-- 添加/编辑表单弹窗 -->
    <GearForm
      v-model="showAddForm"
      :gear="editingGear"
      @save="handleSave"
    />

    <!-- 装备详情弹窗 -->
    <GearDetail
      v-model="showDetail"
      :gear="detailGear"
      @maintenance="handleMaintenance"
    />

    <!-- 删除确认对话框 -->
    <ConfirmDialog
      v-model="showDeleteConfirm"
      title="删除装备"
      :message="`确定要删除装备「${deletingGear?.name}」吗？此操作将同时从所有清单中移除该装备。`"
      confirm-text="删除"
      cancel-text="取消"
      @confirm="confirmDelete"
    />

    <!-- 加载状态 -->
    <div v-if="loading" class="flex items-center justify-center py-12">
      <LoadingSpinner />
    </div>

    <!-- 空状态 -->
    <div 
      v-else-if="filteredGears.length === 0 && !searchQuery" 
      class="text-center py-12"
    >
      <div class="text-6xl mb-4">🎒</div>
      <h3 class="text-xl font-semibold text-neutral-900 mb-2">
        还没有装备
      </h3>
      <p class="text-neutral-600 mb-6">
        开始添加你的第一件装备吧！
      </p>
      <BaseButton 
        variant="primary" 
        @click="showAddForm = true"
      >
        添加装备
      </BaseButton>
    </div>

    <!-- 搜索无结果 -->
    <div 
      v-else-if="filteredGears.length === 0 && searchQuery" 
      class="text-center py-12"
    >
      <div class="text-6xl mb-4">🔍</div>
      <h3 class="text-xl font-semibold text-neutral-900 mb-2">
        未找到相关装备
      </h3>
      <p class="text-neutral-600">
        尝试使用其他关键词搜索
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useGearStore } from '../stores/useGearStore'
import type { Gear } from '../types/models'
import BaseButton from './BaseButton.vue'
import BaseInput from './BaseInput.vue'
import GearList from './GearList.vue'
import GearForm from './GearForm.vue'
import GearDetail from './GearDetail.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import LoadingSpinner from './LoadingSpinner.vue'

const gearStore = useGearStore()

// 响应式状态
const loading = ref(false)
const searchQuery = ref('')
const showAddForm = ref(false)
const showDetail = ref(false)
const showDeleteConfirm = ref(false)
const editingGear = ref<Gear | null>(null)
const detailGear = ref<Gear | null>(null)
const deletingGear = ref<Gear | null>(null)

// 计算属性：过滤后的装备列表
const filteredGears = computed(() => {
  if (!searchQuery.value.trim()) {
    return gearStore.gears
  }
  
  const query = searchQuery.value.toLowerCase().trim()
  return gearStore.gears.filter(gear => 
    gear.name.toLowerCase().includes(query) ||
    gear.category.toLowerCase().includes(query)
  )
})

// 初始化加载
onMounted(async () => {
  loading.value = true
  try {
    await gearStore.loadGears()
  } catch (error) {
    console.error('Failed to load gears:', error)
  } finally {
    loading.value = false
  }
})

// 处理编辑
const handleEdit = (gear: Gear) => {
  editingGear.value = gear
  showAddForm.value = true
}

// 处理删除
const handleDelete = (gear: Gear) => {
  deletingGear.value = gear
  showDeleteConfirm.value = true
}

// 处理查看详情
const handleViewDetail = (gear: Gear) => {
  detailGear.value = gear
  showDetail.value = true
}

// 处理保存（新增或编辑）
const handleSave = async (gearData: Omit<Gear, 'id'>) => {
  try {
    if (editingGear.value) {
      // 编辑模式
      await gearStore.updateGear(editingGear.value.id, gearData)
    } else {
      // 新增模式
      await gearStore.addGear(gearData)
    }
    
    // 重置状态
    showAddForm.value = false
    editingGear.value = null
  } catch (error) {
    console.error('Failed to save gear:', error)
    // TODO: 显示错误提示
  }
}

// 确认删除
const confirmDelete = async () => {
  if (!deletingGear.value) return
  
  try {
    await gearStore.deleteGear(deletingGear.value.id)
    deletingGear.value = null
  } catch (error) {
    console.error('Failed to delete gear:', error)
    // TODO: 显示错误提示
  }
}

// 处理保养
const handleMaintenance = async (gear: Gear) => {
  try {
    await gearStore.performMaintenance(gear.id)
    showDetail.value = false
  } catch (error) {
    console.error('Failed to perform maintenance:', error)
    // TODO: 显示错误提示
  }
}
</script>