<template>
  <div class="mobile-optimized">
    <!-- 虚拟滚动模式（超过20个项目时启用） -->
    <VirtualScroll
      v-if="gears.length > 20"
      :items="gears"
      :item-height="120"
      :container-height="containerHeight"
      key-field="id"
      class="h-full"
    >
      <template #default="{ item: gear }">
        <div class="mb-3">
          <GearItem
            :gear="gear"
            @edit="$emit('edit', gear)"
            @delete="$emit('delete', gear)"
            @view-detail="$emit('view-detail', gear)"
          />
        </div>
      </template>
    </VirtualScroll>

    <!-- 普通模式（少于20个项目时） -->
    <div v-else class="space-y-3">
      <TransitionGroup
        name="gear-list"
        tag="div"
        class="space-y-3"
      >
        <GearItem
          v-for="gear in gears"
          :key="gear.id"
          :gear="gear"
          @edit="$emit('edit', gear)"
          @delete="$emit('delete', gear)"
          @view-detail="$emit('view-detail', gear)"
        />
      </TransitionGroup>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Gear } from '../types/models'
import GearItem from './GearItem.vue'
import VirtualScroll from './VirtualScroll.vue'

interface Props {
  gears: Gear[]
}

interface Emits {
  (e: 'edit', gear: Gear): void
  (e: 'delete', gear: Gear): void
  (e: 'view-detail', gear: Gear): void
}

defineProps<Props>()
defineEmits<Emits>()

// 计算容器高度（基于视口高度）
const containerHeight = computed(() => {
  // 减去导航栏、标题等固定元素的高度
  return Math.max(400, window.innerHeight - 200)
})
</script>

<style scoped>
.gear-list-enter-active,
.gear-list-leave-active {
  transition: all 0.3s ease;
}

.gear-list-enter-from {
  opacity: 0;
  transform: translateX(-20px);
}

.gear-list-leave-to {
  opacity: 0;
  transform: translateX(20px);
}

.gear-list-move {
  transition: transform 0.3s ease;
}
</style>