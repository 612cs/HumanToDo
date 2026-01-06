<script setup lang="ts">
import { ref, onMounted, onUnmounted, provide } from 'vue'
import { useGearStore } from './stores/useGearStore'
import { useKitStore } from './stores/useKitStore'
import { db } from './db/database'
import Dashboard from './components/Dashboard.vue'
import GearWarehouse from './components/GearWarehouse.vue'
import KitEditor from './components/KitEditor.vue'
import LoadingSpinner from './components/LoadingSpinner.vue'
import ErrorToast from './components/ErrorToast.vue'

// 视图类型
type ViewType = 'dashboard' | 'warehouse' | 'editor'

// 响应式状态
const currentView = ref<ViewType>('dashboard')
const isLoading = ref(true)
const errorMessage = ref('')
const showError = ref(false)

// Stores
const gearStore = useGearStore()
const kitStore = useKitStore()

// 全局加载状态管理
const globalLoading = ref(false)
provide('globalLoading', globalLoading)

// 导航到指定视图
const navigateTo = (view: ViewType) => {
  currentView.value = view
}

// 显示错误提示
const showErrorToast = (message: string) => {
  errorMessage.value = message
  showError.value = true
}

// 初始化应用
const initializeApp = async () => {
  try {
    isLoading.value = true
    
    // 使用增强的数据库初始化方法
    await db.initialize()
    
    // 加载初始数据
    await Promise.all([
      gearStore.loadGears(),
      kitStore.loadKits()
    ])

    console.log('应用初始化完成')
  } catch (error) {
    console.error('应用初始化失败:', error)
    showErrorToast(error instanceof Error ? error.message : '应用初始化失败，请刷新页面重试')
  } finally {
    isLoading.value = false
  }
}

// 处理仪表盘事件
const handleViewKit = () => {
  navigateTo('editor')
}

const handleAddGear = () => {
  navigateTo('warehouse')
}

const handleCreateKit = async (name: string, backpackType: number) => {
  try {
    globalLoading.value = true
    const kit = await kitStore.createKit(name, backpackType)
    kitStore.currentKit = kit
    navigateTo('editor')
  } catch (error) {
    console.error('创建清单失败:', error)
    showErrorToast('创建清单失败，请重试')
  } finally {
    globalLoading.value = false
  }
}

// 监听全局错误事件
const handleGlobalError = (event: CustomEvent) => {
  showErrorToast(event.detail.message)
}

// 生命周期钩子
onMounted(() => {
  initializeApp()
  
  // 监听全局错误事件
  window.addEventListener('app-error', handleGlobalError as EventListener)
})

// 清理事件监听器
onUnmounted(() => {
  window.removeEventListener('app-error', handleGlobalError as EventListener)
})
</script>

<template>
  <div class="min-h-screen bg-neutral-50 mobile-optimized overflow-x-hidden">
    <!-- 全局加载状态 -->
    <div v-if="isLoading" class="flex items-center justify-center min-h-screen">
      <div class="text-center">
        <LoadingSpinner class="mx-auto mb-4" />
        <p class="text-neutral-600">正在初始化应用...</p>
      </div>
    </div>

    <!-- 主应用内容 -->
    <div v-else class="flex flex-col min-h-screen">
      <!-- 主内容区域 -->
      <main class="flex-1 pb-20">
        <Transition
          name="view"
          mode="out-in"
        >
          <Dashboard
            v-if="currentView === 'dashboard'"
            @view-kit="handleViewKit"
            @add-gear="handleAddGear"
            @create-kit="handleCreateKit"
          />
          <GearWarehouse
            v-else-if="currentView === 'warehouse'"
          />
          <KitEditor
            v-else-if="currentView === 'editor'"
          />
        </Transition>
      </main>

      <!-- 底部导航栏 -->
      <nav class="fixed bottom-0 left-0 right-0 bg-white border-t border-neutral-200 safe-area-bottom mobile-optimized">
        <div class="flex">
          <!-- 仪表盘 -->
          <button
            @click="navigateTo('dashboard')"
            class="
              flex-1 flex flex-col items-center py-3 px-2 
              min-h-[60px]
              transition-colors duration-200
              touch-target
              gpu-accelerated
              active:scale-95
            "
            :class="{
              'text-dopamine-purple': currentView === 'dashboard',
              'text-neutral-600': currentView !== 'dashboard'
            }"
          >
            <div class="text-2xl mb-1">📊</div>
            <span class="text-xs font-medium">仪表盘</span>
          </button>

          <!-- 装备库 -->
          <button
            @click="navigateTo('warehouse')"
            class="
              flex-1 flex flex-col items-center py-3 px-2 
              min-h-[60px]
              transition-colors duration-200
              touch-target
              gpu-accelerated
              active:scale-95
            "
            :class="{
              'text-dopamine-purple': currentView === 'warehouse',
              'text-neutral-600': currentView !== 'warehouse'
            }"
          >
            <div class="text-2xl mb-1">🎒</div>
            <span class="text-xs font-medium">装备库</span>
          </button>

          <!-- 清单编辑器 -->
          <button
            @click="navigateTo('editor')"
            class="
              flex-1 flex flex-col items-center py-3 px-2 
              min-h-[60px]
              transition-colors duration-200
              touch-target
              gpu-accelerated
              active:scale-95
            "
            :class="{
              'text-dopamine-purple': currentView === 'editor',
              'text-neutral-600': currentView !== 'editor'
            }"
          >
            <div class="text-2xl mb-1">📝</div>
            <span class="text-xs font-medium">清单</span>
          </button>
        </div>
      </nav>
    </div>

    <!-- 全局错误提示 -->
    <ErrorToast
      v-model="showError"
      :message="errorMessage"
    />

    <!-- 全局加载遮罩 -->
    <div
      v-if="globalLoading"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
    >
      <div class="bg-white rounded-2xl p-6 text-center">
        <LoadingSpinner class="mx-auto mb-4" />
        <p class="text-neutral-600">处理中...</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 视图切换动画 */
.view-enter-active,
.view-leave-active {
  transition: all 0.3s ease;
}

.view-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.view-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

/* 安全区域适配 */
.safe-area-bottom {
  padding-bottom: env(safe-area-inset-bottom);
}

/* 触摸优化 */
nav button {
  min-height: 60px;
  touch-action: manipulation;
}
</style>
