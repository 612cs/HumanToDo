<template>
  <div class="space-y-3">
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
</template>

<script setup lang="ts">
import type { Gear } from '../types/models'
import GearItem from './GearItem.vue'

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