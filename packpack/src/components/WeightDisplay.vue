<template>
  <div class="space-y-3">
    <!-- 总重量 -->
    <div class="flex items-center justify-between">
      <span class="text-neutral-600 text-sm font-medium">总重量</span>
      <span class="text-2xl font-bold text-neutral-900">
        {{ formatWeight(totalWeight) }}
      </span>
    </div>
    
    <!-- 基础重量 -->
    <div class="flex items-center justify-between">
      <span class="text-neutral-600 text-sm font-medium">基础重量</span>
      <span class="text-xl font-semibold text-neutral-700">
        {{ formatWeight(baseWeight) }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  totalWeight: number // 总重量（kg）
  baseWeight: number // 基础重量（kg）
}

defineProps<Props>()

/**
 * 格式化重量显示
 * 将重量转换为 kg 并保留两位小数
 */
function formatWeight(weightKg: number): string {
  return `${weightKg.toFixed(2)} kg`
}
</script>
