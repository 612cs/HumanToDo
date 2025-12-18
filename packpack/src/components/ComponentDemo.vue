<template>
  <div class="min-h-screen bg-neutral-50 p-4">
    <div class="max-w-2xl mx-auto space-y-6">
      <h1 class="text-3xl font-bold text-neutral-900 text-center mb-8">
        PackLight UI 组件演示
      </h1>

      <!-- 卡片演示 -->
      <BaseCard title="装备信息" hoverable>
        <div class="space-y-4">
          <BaseInput
            v-model="gearName"
            label="装备名称"
            placeholder="请输入装备名称"
            required
          />
          
          <BaseInput
            v-model="gearWeight"
            type="number"
            label="重量 (克)"
            placeholder="请输入重量"
            required
          />
          
          <div class="flex gap-3">
            <BaseButton variant="primary" @click="showSuccess">
              保存装备
            </BaseButton>
            <BaseButton variant="secondary" @click="showError">
              测试错误
            </BaseButton>
            <BaseButton variant="danger" @click="showConfirm">
              删除装备
            </BaseButton>
          </div>
        </div>
      </BaseCard>

      <!-- 加载演示 -->
      <BaseCard title="加载状态演示">
        <div class="space-y-4">
          <LoadingSpinner size="sm" text="小尺寸加载" />
          <LoadingSpinner size="md" text="中等尺寸加载" />
          <LoadingSpinner size="lg" text="大尺寸加载" />
        </div>
      </BaseCard>

      <!-- 按钮变体演示 -->
      <BaseCard title="按钮样式演示">
        <div class="grid grid-cols-2 gap-3">
          <BaseButton variant="primary">主要按钮</BaseButton>
          <BaseButton variant="secondary">次要按钮</BaseButton>
          <BaseButton variant="success">成功按钮</BaseButton>
          <BaseButton variant="danger">危险按钮</BaseButton>
          <BaseButton variant="primary" loading>加载中...</BaseButton>
          <BaseButton variant="secondary" disabled>禁用按钮</BaseButton>
        </div>
      </BaseCard>
    </div>

    <!-- 确认对话框 -->
    <ConfirmDialog
      v-model="showConfirmDialog"
      title="确认删除"
      message="确定要删除这个装备吗？此操作无法撤销。"
      confirm-text="删除"
      cancel-text="取消"
      @confirm="handleDelete"
      @cancel="handleCancel"
    />

    <!-- 错误提示 -->
    <ErrorToast
      v-model="showErrorToast"
      title="操作失败"
      message="保存装备时发生错误，请重试。"
      @close="showErrorToast = false"
    />

    <!-- 成功提示 -->
    <ErrorToast
      v-model="showSuccessToast"
      title="操作成功"
      message="装备已成功保存到装备库。"
      @close="showSuccessToast = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  BaseCard,
  BaseInput,
  BaseButton,
  LoadingSpinner,
  ConfirmDialog,
  ErrorToast
} from './index'

const gearName = ref('')
const gearWeight = ref<number | string>('')

const showConfirmDialog = ref(false)
const showErrorToast = ref(false)
const showSuccessToast = ref(false)

const showSuccess = () => {
  showSuccessToast.value = true
}

const showError = () => {
  showErrorToast.value = true
}

const showConfirm = () => {
  showConfirmDialog.value = true
}

const handleDelete = () => {
  console.log('装备已删除')
  showConfirmDialog.value = false
}

const handleCancel = () => {
  console.log('取消删除')
  showConfirmDialog.value = false
}
</script>