<template>
  <div class="bg-white rounded-3xl p-6 shadow-lg">
    <h3 class="text-xl font-bold text-neutral-900 mb-6">数据管理</h3>
    
    <!-- 存储使用情况 -->
    <div class="mb-6">
      <h4 class="font-semibold text-neutral-800 mb-3">存储使用情况</h4>
      <div class="bg-neutral-50 rounded-2xl p-4">
        <div class="flex justify-between items-center mb-2">
          <span class="text-sm text-neutral-600">已使用</span>
          <span class="text-sm font-medium text-neutral-900">
            {{ formatBytes(storageInfo.used) }} / {{ formatBytes(storageInfo.quota) }}
          </span>
        </div>
        <div class="w-full bg-neutral-200 rounded-full h-2">
          <div 
            class="h-2 rounded-full transition-all duration-300"
            :class="{
              'bg-dopamine-green': storageInfo.usagePercentage < 70,
              'bg-dopamine-yellow': storageInfo.usagePercentage >= 70 && storageInfo.usagePercentage < 90,
              'bg-dopamine-red': storageInfo.usagePercentage >= 90
            }"
            :style="{ width: `${Math.min(storageInfo.usagePercentage, 100)}%` }"
          ></div>
        </div>
        <p class="text-xs text-neutral-500 mt-2">
          使用率: {{ storageInfo.usagePercentage.toFixed(1) }}%
        </p>
      </div>
    </div>

    <!-- 数据导出 -->
    <div class="mb-6">
      <h4 class="font-semibold text-neutral-800 mb-3">数据导出</h4>
      <div class="space-y-3">
        <button
          @click="exportJSON"
          :disabled="isExporting"
          class="
            w-full flex items-center justify-center gap-3
            px-4 py-3
            bg-dopamine-blue text-white
            rounded-2xl font-medium
            transition-all duration-200
            hover:shadow-lg
            disabled:opacity-50 disabled:cursor-not-allowed
            active:scale-95
          "
        >
          <span class="text-lg">📦</span>
          <span>导出完整数据 (JSON)</span>
        </button>
        
        <button
          @click="exportCSV"
          :disabled="isExporting"
          class="
            w-full flex items-center justify-center gap-3
            px-4 py-3
            bg-dopamine-green text-white
            rounded-2xl font-medium
            transition-all duration-200
            hover:shadow-lg
            disabled:opacity-50 disabled:cursor-not-allowed
            active:scale-95
          "
        >
          <span class="text-lg">📊</span>
          <span>导出装备清单 (CSV)</span>
        </button>
      </div>
    </div>

    <!-- 数据导入 -->
    <div class="mb-6">
      <h4 class="font-semibold text-neutral-800 mb-3">数据导入</h4>
      <div class="border-2 border-dashed border-neutral-300 rounded-2xl p-6 text-center">
        <input
          ref="fileInput"
          type="file"
          accept=".json"
          @change="handleFileSelect"
          class="hidden"
        >
        <button
          @click="triggerFileSelect"
          :disabled="isImporting"
          class="
            flex items-center justify-center gap-3 mx-auto
            px-6 py-3
            bg-dopamine-purple text-white
            rounded-2xl font-medium
            transition-all duration-200
            hover:shadow-lg
            disabled:opacity-50 disabled:cursor-not-allowed
            active:scale-95
          "
        >
          <span class="text-lg">📁</span>
          <span>选择 JSON 文件导入</span>
        </button>
        <p class="text-xs text-neutral-500 mt-2">
          ⚠️ 导入将覆盖现有数据，请先备份
        </p>
      </div>
    </div>

    <!-- 数据统计 -->
    <div>
      <h4 class="font-semibold text-neutral-800 mb-3">数据统计</h4>
      <div class="grid grid-cols-2 gap-4">
        <div class="bg-neutral-50 rounded-2xl p-4 text-center">
          <div class="text-2xl font-bold text-dopamine-blue">{{ gearCount }}</div>
          <div class="text-sm text-neutral-600">装备数量</div>
        </div>
        <div class="bg-neutral-50 rounded-2xl p-4 text-center">
          <div class="text-2xl font-bold text-dopamine-purple">{{ kitCount }}</div>
          <div class="text-sm text-neutral-600">清单数量</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useGearStore } from '../stores/useGearStore'
import { useKitStore } from '../stores/useKitStore'
import { db } from '../db/database'
import { 
  exportAllData, 
  downloadJSON, 
  exportGearsAsCSV, 
  downloadCSV,
  importData,
  validateImportData
} from '../utils/dataExport'

interface Emits {
  (e: 'error', message: string): void
  (e: 'success', message: string): void
}

const emit = defineEmits<Emits>()

// 响应式状态
const isExporting = ref(false)
const isImporting = ref(false)
const storageInfo = ref({
  used: 0,
  quota: 0,
  available: 0,
  usagePercentage: 0
})

// 文件输入引用
const fileInput = ref<HTMLInputElement>()

// Stores
const gearStore = useGearStore()
const kitStore = useKitStore()

// 计算属性
const gearCount = computed(() => gearStore.gears.length)
const kitCount = computed(() => kitStore.kits.length)

// 格式化字节数
const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 加载存储信息
const loadStorageInfo = async () => {
  try {
    storageInfo.value = await db.getStorageInfo()
  } catch (error) {
    console.warn('无法获取存储信息:', error)
  }
}

// 导出 JSON 数据
const exportJSON = async () => {
  try {
    isExporting.value = true
    const data = await exportAllData()
    downloadJSON(data)
    emit('success', '数据导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    emit('error', '导出失败，请重试')
  } finally {
    isExporting.value = false
  }
}

// 导出 CSV 数据
const exportCSV = async () => {
  try {
    isExporting.value = true
    const csvContent = await exportGearsAsCSV()
    downloadCSV(csvContent)
    emit('success', '装备清单导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    emit('error', '导出失败，请重试')
  } finally {
    isExporting.value = false
  }
}

// 触发文件选择
const triggerFileSelect = () => {
  fileInput.value?.click()
}

// 处理文件选择
const handleFileSelect = async (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  
  if (!file) return
  
  try {
    isImporting.value = true
    
    // 读取文件内容
    const text = await file.text()
    const data = JSON.parse(text)
    
    // 验证数据格式
    if (!validateImportData(data)) {
      throw new Error('文件格式不正确')
    }
    
    // 导入数据
    await importData(data)
    
    // 重新加载数据到 stores
    await Promise.all([
      gearStore.loadGears(),
      kitStore.loadKits()
    ])
    
    // 更新存储信息
    await loadStorageInfo()
    
    emit('success', '数据导入成功')
  } catch (error) {
    console.error('导入失败:', error)
    emit('error', error instanceof Error ? error.message : '导入失败，请检查文件格式')
  } finally {
    isImporting.value = false
    // 清空文件输入
    if (target) target.value = ''
  }
}

// 组件挂载时加载存储信息
onMounted(() => {
  loadStorageInfo()
})
</script>