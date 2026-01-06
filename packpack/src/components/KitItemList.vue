<template>
  <div class="mobile-optimized">
    <!-- 虚拟滚动模式（超过15个项目时启用） -->
    <VirtualScroll
      v-if="items.length > 15"
      :items="items"
      :item-height="100"
      :container-height="containerHeight"
      key-field="gear_id"
      class="h-full"
    >
      <template #default="{ item }">
        <div class="mb-3">
          <KitItem
            :kit-id="kitId"
            :item="item"
            @remove="$emit('removeItem', item.gear_id)"
          />
        </div>
      </template>
    </VirtualScroll>

    <!-- 普通模式（少于15个项目时） -->
    <div v-else class="space-y-3">
      <TransitionGroup
        name="list"
        tag="div"
        class="space-y-3"
      >
        <KitItem
          v-for="item in items"
          :key="item.gear_id"
          :kit-id="kitId"
          :item="item"
          @remove="$emit('removeItem', item.gear_id)"
        />
      </TransitionGroup>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import KitItem from './KitItem.vue'
import VirtualScroll from './VirtualScroll.vue'
import type { KitItem as KitItemType } from '../types/models'

interface Props {
  kitId: string
  items: KitItemType[]
}

interface Emits {
  (e: 'removeItem', gearId: string): void
}

defineProps<Props>()
defineEmits<Emits>()

// 计算容器高度
const containerHeight = computed(() => {
  return Math.max(300, window.innerHeight - 300)
})
</script>

<style scoped>
.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}

.list-enter-from {
  opacity: 0;
  transform: translateX(-20px);
}

.list-leave-to {
  opacity: 0;
  transform: translateX(20px);
}

.list-move {
  transition: transform 0.3s ease;
}
</style>