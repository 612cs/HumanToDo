<template>
  <div 
    ref="containerRef"
    class="virtual-scroll-container"
    @scroll="handleScroll"
  >
    <!-- 总高度占位符 -->
    <div :style="{ height: totalHeight + 'px', position: 'relative' }">
      <!-- 可见项目容器 -->
      <div 
        :style="{ 
          transform: `translateY(${offsetY}px)`,
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0
        }"
      >
        <slot 
          v-for="(item, index) in visibleItems" 
          :key="getItemKey(item, startIndex + index)"
          :item="item"
          :index="startIndex + index"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

interface Props {
  items: T[]
  itemHeight: number
  containerHeight?: number
  overscan?: number
  keyField?: keyof T
}

const props = withDefaults(defineProps<Props>(), {
  containerHeight: 400,
  overscan: 5,
  keyField: 'id' as keyof T
})

const containerRef = ref<HTMLElement>()
const scrollTop = ref(0)

// 计算属性
const totalHeight = computed(() => props.items.length * props.itemHeight)

const startIndex = computed(() => {
  const index = Math.floor(scrollTop.value / props.itemHeight) - props.overscan
  return Math.max(0, index)
})

const endIndex = computed(() => {
  const visibleCount = Math.ceil(props.containerHeight / props.itemHeight)
  const index = startIndex.value + visibleCount + props.overscan * 2
  return Math.min(props.items.length - 1, index)
})

const visibleItems = computed(() => {
  return props.items.slice(startIndex.value, endIndex.value + 1)
})

const offsetY = computed(() => startIndex.value * props.itemHeight)

// 获取项目的唯一键
const getItemKey = (item: T, index: number): string | number => {
  if (props.keyField && item && typeof item === 'object' && props.keyField in item) {
    const key = item[props.keyField]
    return typeof key === 'string' || typeof key === 'number' ? key : index
  }
  return index
}

// 滚动处理
const handleScroll = (event: Event) => {
  const target = event.target as HTMLElement
  scrollTop.value = target.scrollTop
}

// 滚动到指定项目
const scrollToItem = (index: number, behavior: ScrollBehavior = 'smooth') => {
  if (!containerRef.value) return
  
  const targetScrollTop = index * props.itemHeight
  containerRef.value.scrollTo({
    top: targetScrollTop,
    behavior
  })
}

// 滚动到顶部
const scrollToTop = (behavior: ScrollBehavior = 'smooth') => {
  scrollToItem(0, behavior)
}

// 暴露方法
defineExpose({
  scrollToItem,
  scrollToTop
})

// 监听容器高度变化
let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (containerRef.value && window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => {
      // 容器大小变化时重新计算
      if (containerRef.value) {
        scrollTop.value = containerRef.value.scrollTop
      }
    })
    resizeObserver.observe(containerRef.value)
  }
})

onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect()
  }
})

// 监听 items 变化，重置滚动位置
watch(() => props.items.length, () => {
  scrollToTop('auto')
})
</script>

<style scoped>
.virtual-scroll-container {
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
</style>