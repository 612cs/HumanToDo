# 设计文档

## 概述

PackLight 是一个基于 Vue 3 的单页应用（SPA），采用本地优先（Local-First）架构。应用完全运行在浏览器端，使用 IndexedDB 作为持久化存储，无需后端服务器。核心设计理念是通过多巴胺驱动的视觉反馈系统，将枯燥的装备管理转化为愉悦的交互体验。

### 技术栈

- **前端框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **数据库**: IndexedDB (通过 Dexie.js 封装)
- **UI 样式**: Tailwind CSS
- **状态管理**: Pinia
- **目标平台**: 移动端浏览器 (iOS Safari, Android Chrome, 微信内置浏览器)

## 架构

### 整体架构模式

采用分层架构，从上到下分为：

1. **表现层 (Presentation Layer)**: Vue 组件，负责 UI 渲染和用户交互
2. **状态管理层 (State Management Layer)**: Pinia Stores，管理全局状态和业务逻辑
3. **数据访问层 (Data Access Layer)**: Dexie.js 仓储模式，封装数据库操作
4. **持久化层 (Persistence Layer)**: IndexedDB，浏览器本地存储

```
┌─────────────────────────────────────┐
│   Vue Components (UI)               │
│   - GearList.vue                    │
│   - KitEditor.vue                   │
│   - Dashboard.vue                   │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│   Pinia Stores                      │
│   - useGearStore                    │
│   - useKitStore                     │
│   - useWeightStore                  │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│   Data Repositories                 │
│   - GearRepository                  │
│   - KitRepository                   │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│   Dexie.js Database                 │
│   - gear (table)                    │
│   - kits (table)                    │
└─────────────────────────────────────┘
```

### 数据流

**读取流程**:
1. 组件调用 Composable (如 `useGearStore()`)
2. Composable 调用 Repository 的查询方法
3. Repository 通过 Dexie.js 从 IndexedDB 读取数据
4. 数据返回并更新 Vue 的响应式状态
5. 组件自动重新渲染

**写入流程**:
1. 用户触发操作（如添加装备）
2. 组件调用 Composable 的方法
3. Composable 执行业务逻辑验证
4. 调用 Repository 的写入方法
5. Repository 通过 Dexie.js 异步写入 IndexedDB
6. 写入成功后更新本地响应式状态
7. UI 自动更新

## 组件与接口

### 核心组件

#### 1. App.vue (根组件)
- 职责：应用入口，路由容器，全局状态初始化
- 生命周期：
  - `onMounted`: 初始化数据库连接，加载初始数据

#### 2. GearWarehouse.vue (装备库视图)
- 职责：展示所有装备，提供增删改查功能
- 子组件：
  - `GearList.vue`: 装备列表渲染
  - `GearForm.vue`: 装备编辑表单（弹窗）
  - `GearItem.vue`: 单个装备卡片

#### 3. KitEditor.vue (清单编辑器)
- 职责：创建和编辑打包清单
- 子组件：
  - `BackpackSelector.vue`: 背包策略选择器
  - `KitItemList.vue`: 清单物品列表
  - `GearPicker.vue`: 从装备库选择物品的弹窗

#### 4. Dashboard.vue (可视化仪表盘)
- 职责：展示重量指标和进度条
- 子组件：
  - `WeightDisplay.vue`: 重量数字显示（总重/基础重）
  - `LoadProgressBar.vue`: 动态进度条
  - `FeedbackMessage.vue`: 情绪化提示文案

#### 5. ConfirmDialog.vue (确认对话框)
- 职责：通用的二次确认组件
- Props: `title`, `message`, `onConfirm`, `onCancel`

### Pinia Stores

#### useGearStore
```typescript
interface Gear {
  id: string;
  name: string;
  weight_g: number;
  category: string;
  is_consumable: boolean;
  is_worn: boolean;
  usage_count: number;
  maintenance_threshold: number | null;
  last_maintenance_date: number | null;
}

export const useGearStore = defineStore('gear', () => {
  const gears = ref<Gear[]>([]);
  const gearRepository = new GearRepository();
  
  async function loadGears(): Promise<void> {
    gears.value = await gearRepository.getAll();
  }
  
  async function addGear(gear: Omit<Gear, 'id'>): Promise<Gear> {
    const created = await gearRepository.create(gear);
    gears.value.push(created);
    return created;
  }
  
  async function updateGear(id: string, updates: Partial<Gear>): Promise<void> {
    await gearRepository.update(id, updates);
    const index = gears.value.findIndex(g => g.id === id);
    if (index !== -1) {
      gears.value[index] = { ...gears.value[index], ...updates };
    }
  }
  
  async function deleteGear(id: string): Promise<void> {
    await gearRepository.delete(id);
    gears.value = gears.value.filter(g => g.id !== id);
    // 触发清单更新
    const kitStore = useKitStore();
    await kitStore.removeGearFromAllKits(id);
  }
  
  async function incrementUsageCount(id: string): Promise<void> {
    const gear = gears.value.find(g => g.id === id);
    if (!gear) return;
    
    const newCount = gear.usage_count + 1;
    await updateGear(id, { usage_count: newCount });
  }
  
  async function performMaintenance(id: string): Promise<void> {
    await updateGear(id, {
      usage_count: 0,
      last_maintenance_date: Date.now()
    });
  }
  
  function needsMaintenance(gear: Gear): boolean {
    if (!gear.maintenance_threshold) return false;
    return gear.usage_count >= gear.maintenance_threshold;
  }
  
  return { 
    gears, 
    loadGears, 
    addGear, 
    updateGear, 
    deleteGear,
    incrementUsageCount,
    performMaintenance,
    needsMaintenance
  };
});
```

#### useKitStore
```typescript
interface KitItem {
  gear_id: string;
  quantity: number;
  is_packed: boolean;
}

interface Kit {
  id: string;
  name: string;
  backpack_type: number; // 1=20L, 2=45L, 3=65L+
  created_at: number;
  items: KitItem[];
}

export const useKitStore = defineStore('kit', () => {
  const kits = ref<Kit[]>([]);
  const currentKit = ref<Kit | null>(null);
  const kitRepository = new KitRepository();
  
  async function loadKits(): Promise<void> {
    kits.value = await kitRepository.getAll();
  }
  
  async function createKit(name: string, backpackType: number): Promise<Kit> {
    const kit = await kitRepository.create({
      name,
      backpack_type: backpackType,
      created_at: Date.now(),
      items: []
    });
    kits.value.push(kit);
    return kit;
  }
  
  async function updateKit(id: string, updates: Partial<Kit>): Promise<void> {
    await kitRepository.update(id, updates);
    const index = kits.value.findIndex(k => k.id === id);
    if (index !== -1) {
      kits.value[index] = { ...kits.value[index], ...updates };
    }
    if (currentKit.value?.id === id) {
      currentKit.value = { ...currentKit.value, ...updates };
    }
  }
  
  async function deleteKit(id: string): Promise<void> {
    await kitRepository.delete(id);
    kits.value = kits.value.filter(k => k.id !== id);
    if (currentKit.value?.id === id) {
      currentKit.value = null;
    }
  }
  
  async function addItemToKit(kitId: string, gearId: string, quantity: number): Promise<void> {
    const kit = kits.value.find(k => k.id === kitId);
    if (!kit) return;
    
    const existingItem = kit.items.find(item => item.gear_id === gearId);
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      kit.items.push({ gear_id: gearId, quantity, is_packed: false });
    }
    
    await kitRepository.update(kitId, { items: kit.items });
  }
  
  async function removeItemFromKit(kitId: string, gearId: string): Promise<void> {
    const kit = kits.value.find(k => k.id === kitId);
    if (!kit) return;
    
    kit.items = kit.items.filter(item => item.gear_id !== gearId);
    await kitRepository.update(kitId, { items: kit.items });
  }
  
  async function removeGearFromAllKits(gearId: string): Promise<void> {
    for (const kit of kits.value) {
      const hadItem = kit.items.some(item => item.gear_id === gearId);
      if (hadItem) {
        kit.items = kit.items.filter(item => item.gear_id !== gearId);
        await kitRepository.update(kit.id, { items: kit.items });
      }
    }
  }
  
  return { 
    kits, 
    currentKit, 
    loadKits, 
    createKit, 
    updateKit, 
    deleteKit, 
    addItemToKit, 
    removeItemFromKit,
    removeGearFromAllKits
  };
});
```

#### useWeightStore
```typescript
interface WeightMetrics {
  totalWeight: number;    // 总重量 (kg)
  baseWeight: number;     // 基础重量 (kg)
  loadRatio: number;      // 负重率 (0-1)
  colorZone: 'green' | 'yellow' | 'red';
  warningMessage: string;
}

export const useWeightStore = defineStore('weight', () => {
  const gearStore = useGearStore();
  const kitStore = useKitStore();
  
  const metrics = computed<WeightMetrics>(() => {
    const kit = kitStore.currentKit;
    if (!kit) {
      return {
        totalWeight: 0,
        baseWeight: 0,
        loadRatio: 0,
        colorZone: 'green',
        warningMessage: ''
      };
    }
    
    let totalWeightG = 0;
    let baseWeightG = 0;
    
    for (const item of kit.items) {
      const gear = gearStore.gears.find(g => g.id === item.gear_id);
      if (!gear) continue;
      
      const itemWeight = gear.weight_g * item.quantity;
      totalWeightG += itemWeight;
      
      if (!gear.is_consumable && !gear.is_worn) {
        baseWeightG += itemWeight;
      }
    }
    
    const totalWeight = totalWeightG / 1000;
    const baseWeight = baseWeightG / 1000;
    
    const backpackStrategy = BACKPACK_STRATEGIES.find(s => s.id === kit.backpack_type);
    const weightLimit = backpackStrategy?.weight_limit_kg || 15;
    const loadRatio = totalWeight / weightLimit;
    
    let colorZone: 'green' | 'yellow' | 'red';
    let warningMessage = '';
    
    if (loadRatio < 0.5) {
      colorZone = 'green';
      warningMessage = '负重舒适，轻松出行！';
    } else if (loadRatio < 0.8) {
      colorZone = 'yellow';
      warningMessage = '负重适中，注意体力分配';
    } else if (loadRatio < 1.0) {
      colorZone = 'red';
      warningMessage = '负重较重，建议精简装备';
    } else {
      colorZone = 'red';
      warningMessage = '⚠️ 膝盖在报警！负重超标！';
    }
    
    return {
      totalWeight,
      baseWeight,
      loadRatio,
      colorZone,
      warningMessage
    };
  });
  
  return { metrics };
});
```

### 数据访问层

#### GearRepository
```typescript
class GearRepository {
  private db: Dexie;
  
  async getAll(): Promise<Gear[]>;
  async getById(id: string): Promise<Gear | undefined>;
  async create(gear: Omit<Gear, 'id'>): Promise<Gear>;
  async update(id: string, updates: Partial<Gear>): Promise<void>;
  async delete(id: string): Promise<void>;
  async findByCategory(category: string): Promise<Gear[]>;
}
```

#### KitRepository
```typescript
class KitRepository {
  private db: Dexie;
  
  async getAll(): Promise<Kit[]>;
  async getById(id: string): Promise<Kit | undefined>;
  async create(kit: Omit<Kit, 'id'>): Promise<Kit>;
  async update(id: string, updates: Partial<Kit>): Promise<void>;
  async delete(id: string): Promise<void>;
  async removeGearFromAllKits(gearId: string): Promise<void>; // 级联删除
}
```

## 数据模型

### Dexie.js Schema 定义

```typescript
import Dexie, { Table } from 'dexie';

class PackLightDatabase extends Dexie {
  gear!: Table<Gear, string>;
  kits!: Table<Kit, string>;

  constructor() {
    super('PackLightDB');
    
    this.version(1).stores({
      gear: 'id, name, category, is_consumable, is_worn',
      kits: 'id, name, created_at'
    });
  }
}

export const db = new PackLightDatabase();
```

### Gear 数据模型

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | UUID v4，主键 |
| name | string | 是 | 装备名称 |
| weight_g | number | 是 | 重量（克），必须 > 0 |
| category | string | 是 | 分类（如 'shelter', 'sleep', 'cook'） |
| is_consumable | boolean | 是 | 是否为消耗品 |
| is_worn | boolean | 是 | 是否为穿戴品 |
| usage_count | number | 是 | 使用次数，默认 0 |
| maintenance_threshold | number | 否 | 保养阈值（使用次数），默认 null（不提醒） |
| last_maintenance_date | number | 否 | 上次保养日期（时间戳），默认 null |

**约束**:
- `weight_g` 必须大于 0
- `is_consumable` 和 `is_worn` 不能同时为 true
- `usage_count` 必须 >= 0
- `maintenance_threshold` 如果设置，必须 > 0

### Kit 数据模型

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | UUID v4，主键 |
| name | string | 是 | 清单名称 |
| backpack_type | number | 是 | 背包类型：1(20L), 2(45L), 3(65L+) |
| created_at | number | 是 | 创建时间戳（毫秒） |
| items | KitItem[] | 是 | 物品列表 |

### KitItem 数据模型

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| gear_id | string | 是 | 关联的装备 ID |
| quantity | number | 是 | 数量，必须 >= 1 |
| is_packed | boolean | 是 | 是否已打包（勾选状态） |

### 背包策略配置

```typescript
const BACKPACK_STRATEGIES = [
  { id: 1, name: '轻装包', capacity_l: 20, weight_limit_kg: 8 },
  { id: 2, name: '中型包', capacity_l: 45, weight_limit_kg: 15 },
  { id: 3, name: '重装包', capacity_l: 65, weight_limit_kg: 25 }
] as const;
```

## UI 设计

### 多巴胺设计风格

多巴胺设计风格的核心是通过高饱和度色彩、圆润形状和即时反馈，为用户提供愉悦的视觉体验和情绪价值。

#### 色彩系统

使用 Tailwind CSS 配置自定义色板：

```javascript
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        // 主色调 - 多巴胺高饱和度色彩
        'dopamine': {
          green: '#4ADE80',    // 舒适区 - 薄荷绿
          yellow: '#FACC15',   // 警戒区 - 柠檬黄
          red: '#EF4444',      // 危险区 - 糖果红
          purple: '#8B5CF6',   // 强调色 - 电光紫
          blue: '#3B82F6',     // 辅助色 - 天空蓝
          pink: '#EC4899',     // 点缀色 - 樱花粉
        },
        // 中性色
        'neutral': {
          50: '#FAFAFA',
          100: '#F5F5F5',
          200: '#E5E5E5',
          800: '#262626',
          900: '#171717',
        }
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'dopamine': '0 4px 20px rgba(139, 92, 246, 0.15)',
        'dopamine-lg': '0 8px 30px rgba(139, 92, 246, 0.25)',
      }
    }
  }
}
```

#### 色彩使用规则

1. **背景色**:
   - 主背景：`bg-neutral-50`（浅灰白）
   - 卡片背景：`bg-white`
   - 深色模式（可选）：`bg-neutral-900`

2. **功能色**:
   - 成功/舒适：`dopamine-green`
   - 警告/适中：`dopamine-yellow`
   - 危险/超载：`dopamine-red`
   - 主要操作：`dopamine-purple`
   - 次要操作：`dopamine-blue`

3. **文字色**:
   - 主文字：`text-neutral-900`
   - 次要文字：`text-neutral-600`
   - 反色文字：`text-white`

#### 组件设计规范

##### 1. 按钮 (Button)

```vue
<!-- 主要按钮 -->
<button class="
  px-6 py-3 
  bg-dopamine-purple 
  text-white 
  rounded-2xl 
  font-semibold
  shadow-dopamine
  active:scale-95
  transition-all duration-300
  hover:shadow-dopamine-lg
">
  添加装备
</button>

<!-- 次要按钮 -->
<button class="
  px-6 py-3 
  bg-white 
  text-dopamine-purple 
  border-2 border-dopamine-purple
  rounded-2xl 
  font-semibold
  active:scale-95
  transition-all duration-300
">
  取消
</button>

<!-- 危险按钮 -->
<button class="
  px-6 py-3 
  bg-dopamine-red 
  text-white 
  rounded-2xl 
  font-semibold
  active:scale-95
  transition-all duration-300
">
  删除
</button>
```

##### 2. 卡片 (Card)

```vue
<div class="
  bg-white 
  rounded-3xl 
  p-6 
  shadow-lg
  border-2 border-transparent
  hover:border-dopamine-purple
  transition-all duration-300
">
  <!-- 卡片内容 -->
</div>
```

##### 3. 输入框 (Input)

```vue
<input class="
  w-full
  px-4 py-3
  bg-neutral-100
  border-2 border-transparent
  rounded-xl
  focus:border-dopamine-purple
  focus:bg-white
  focus:outline-none
  transition-all duration-300
  text-neutral-900
  placeholder-neutral-400
" 
placeholder="装备名称"
/>
```

##### 4. 进度条 (Progress Bar)

```vue
<div class="relative w-full h-8 bg-neutral-200 rounded-full overflow-hidden">
  <!-- 进度填充 -->
  <div 
    class="
      absolute inset-y-0 left-0
      transition-all duration-300 ease-out
      rounded-full
    "
    :class="{
      'bg-dopamine-green': loadRatio < 0.5,
      'bg-dopamine-yellow': loadRatio >= 0.5 && loadRatio < 0.8,
      'bg-dopamine-red': loadRatio >= 0.8
    }"
    :style="{ width: `${Math.min(loadRatio * 100, 100)}%` }"
  >
    <!-- 动画光泽效果 -->
    <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
  </div>
  
  <!-- 百分比文字 -->
  <div class="absolute inset-0 flex items-center justify-center">
    <span class="text-sm font-bold text-neutral-900">
      {{ Math.round(loadRatio * 100) }}%
    </span>
  </div>
</div>
```

##### 5. 装备物品卡片

```vue
<div class="
  flex items-center gap-4
  bg-white 
  rounded-2xl 
  p-4 
  shadow-md
  border-l-4
  transition-all duration-300
  hover:shadow-lg
  active:scale-98
"
:class="{
  'border-dopamine-blue': !gear.is_consumable && !gear.is_worn,
  'border-dopamine-yellow': gear.is_consumable,
  'border-dopamine-pink': gear.is_worn
}">
  <!-- 图标 -->
  <div class="
    w-12 h-12 
    rounded-xl 
    flex items-center justify-center
    text-2xl
  "
  :class="{
    'bg-dopamine-blue/10': !gear.is_consumable && !gear.is_worn,
    'bg-dopamine-yellow/10': gear.is_consumable,
    'bg-dopamine-pink/10': gear.is_worn
  }">
    {{ gear.is_consumable ? '🍎' : gear.is_worn ? '👕' : '🎒' }}
  </div>
  
  <!-- 信息 -->
  <div class="flex-1">
    <h3 class="font-semibold text-neutral-900">{{ gear.name }}</h3>
    <p class="text-sm text-neutral-600">{{ gear.weight_g }}g</p>
  </div>
  
  <!-- 操作按钮 -->
  <button class="
    w-10 h-10 
    rounded-xl 
    bg-neutral-100 
    hover:bg-dopamine-red/10
    hover:text-dopamine-red
    transition-all duration-300
  ">
    🗑️
  </button>
</div>
```

#### 页面布局

##### 1. 仪表盘 (Dashboard)

```
┌─────────────────────────────────────┐
│  📊 我的背包                         │
│  ┌───────────────────────────────┐  │
│  │  中型包 (45L)                  │  │
│  │  建议负重: 15kg                │  │
│  └───────────────────────────────┘  │
│                                     │
│  ┌───────────────────────────────┐  │
│  │  总重量: 12.50 kg              │  │
│  │  基础重量: 10.20 kg            │  │
│  └───────────────────────────────┘  │
│                                     │
│  [========83%========>    ]         │
│  ⚠️ 负重较重，建议精简装备           │
│                                     │
│  [查看清单] [添加装备]               │
└─────────────────────────────────────┘
```

##### 2. 装备库 (Gear Warehouse)

```
┌─────────────────────────────────────┐
│  🎒 装备库                [+ 添加]   │
│  ┌─────────────────────────────┐   │
│  │ 🔍 搜索装备...              │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 🎒 黑钻登山杖        250g    │   │
│  │ 基础装备                🗑️  │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 🍎 能量胶 x5         500g    │   │
│  │ 消耗品                  🗑️  │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 👕 冲锋衣            800g    │   │
│  │ 穿戴品                  🗑️  │   │
│  └─────────────────────────────┘   │
└─────────────────────────────────────┘
```

##### 3. 清单编辑器 (Kit Editor)

```
┌─────────────────────────────────────┐
│  📝 周末武功山              [保存]   │
│                                     │
│  选择背包:                           │
│  [轻装包] [中型包✓] [重装包]        │
│                                     │
│  清单物品:                [+ 添加]   │
│  ┌─────────────────────────────┐   │
│  │ ☐ 帐篷 x1           1200g   │   │
│  │    [−] 1 [+]           🗑️  │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ ☑ 睡袋 x1            800g   │   │
│  │    [−] 1 [+]           🗑️  │   │
│  └─────────────────────────────┘   │
│                                     │
│  总重: 2.00 kg | 基础重: 2.00 kg   │
└─────────────────────────────────────┘
```

#### 动画与交互

##### 1. 过渡动画

使用 Tailwind 的 `transition` 类和 Vue 的 `<Transition>` 组件：

```vue
<!-- 页面切换 -->
<Transition
  enter-active-class="transition-all duration-300 ease-out"
  enter-from-class="opacity-0 translate-y-4"
  enter-to-class="opacity-100 translate-y-0"
  leave-active-class="transition-all duration-200 ease-in"
  leave-from-class="opacity-100 translate-y-0"
  leave-to-class="opacity-0 -translate-y-4"
>
  <component :is="currentView" />
</Transition>

<!-- 列表项动画 -->
<TransitionGroup
  name="list"
  tag="div"
  class="space-y-3"
>
  <GearItem
    v-for="gear in gears"
    :key="gear.id"
    :gear="gear"
  />
</TransitionGroup>

<style>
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
</style>
```

##### 2. 按钮反馈

```vue
<button 
  @click="handleClick"
  class="
    transform
    active:scale-95
    transition-transform duration-150
    hover:shadow-lg
  "
>
  点击我
</button>
```

##### 3. 进度条动画

```css
@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

.animate-shimmer {
  animation: shimmer 2s infinite;
}
```

##### 4. 加载状态

```vue
<div class="flex items-center justify-center p-8">
  <div class="
    w-12 h-12 
    border-4 border-dopamine-purple/30
    border-t-dopamine-purple
    rounded-full
    animate-spin
  "></div>
</div>
```

#### 响应式设计

使用 Tailwind 的响应式前缀确保移动端体验：

```vue
<div class="
  container mx-auto
  px-4 sm:px-6 lg:px-8
  py-6
">
  <!-- 网格布局 -->
  <div class="
    grid 
    grid-cols-1 
    sm:grid-cols-2 
    lg:grid-cols-3 
    gap-4
  ">
    <!-- 卡片 -->
  </div>
</div>
```

#### 触摸优化

- 所有可点击元素最小尺寸：44x44px
- 使用 `touch-action: manipulation` 避免双击缩放
- 列表项间距至少 8px，避免误触

```css
.touch-target {
  min-width: 44px;
  min-height: 44px;
  touch-action: manipulation;
}
```

#### 情绪化文案

根据负重率显示不同的鼓励/警告文案：

```typescript
const FEEDBACK_MESSAGES = {
  green: [
    '✨ 负重舒适，轻松出行！',
    '🎉 完美的轻量化配置！',
    '🌟 你是轻量化大师！'
  ],
  yellow: [
    '💪 负重适中，注意体力分配',
    '⚡ 还不错，但可以更轻！',
    '🎯 接近理想负重'
  ],
  red: [
    '⚠️ 负重较重，建议精简装备',
    '🔥 膝盖在报警！',
    '😰 太重了，考虑减负吧'
  ],
  overload: [
    '🚨 膝盖在报警！负重超标！',
    '💥 这是要上天吗？太重了！',
    '⛔ 危险！请立即减负！'
  ]
};
```


## 正确性属性

*属性是指在系统所有有效执行中都应该成立的特征或行为——本质上是关于系统应该做什么的形式化陈述。属性是人类可读规范和机器可验证正确性保证之间的桥梁。*

### 属性 1：装备创建往返一致性
*对于任何*有效的装备数据（名称、重量、类型），创建装备后立即查询应该返回具有相同属性的装备
**验证需求：1.1, 5.1**

### 属性 2：装备类型分类正确性
*对于任何*装备，当设置 `is_consumable=true` 时应被分类为消耗品，当设置 `is_worn=true` 时应被分类为穿戴品，否则应被分类为基础装备
**验证需求：1.2**

### 属性 3：装备编辑持久化
*对于任何*已存在的装备和任何有效的属性更新，编辑后重新查询应该返回更新后的值
**验证需求：1.3**

### 属性 4：装备删除级联一致性
*对于任何*装备和任何引用该装备的清单集合，删除装备后，该装备应从装备库和所有清单中完全移除
**验证需求：1.4, 8.3**

### 属性 5：装备库查询完整性
*对于任何*装备集合，创建后查询装备库应该返回所有已创建的装备
**验证需求：1.5**

### 属性 6：清单创建时背包策略有效性
*对于任何*清单和任何有效的背包策略 ID（1, 2, 3），创建清单时选择的策略应该被正确存储并用于后续计算
**验证需求：2.1, 6.2**

### 属性 7：清单物品数量设置
*对于任何*清单和装备，添加物品时指定的数量应该被正确存储并用于重量计算
**验证需求：2.2**

### 属性 8：清单物品去重累加
*对于任何*清单和装备，多次添加同一装备应该只产生一个条目，且数量应该是所有添加操作的数量之和
**验证需求：2.3**

### 属性 9：清单物品移除后重量更新
*对于任何*包含物品的清单，移除物品后，清单中不应包含该物品，且总重量应该减少该物品的重量贡献
**验证需求：2.4**

### 属性 10：清单内创建装备双向添加
*对于任何*在清单中创建的新装备，该装备应该同时出现在清单的物品列表和装备库中
**验证需求：2.5**

### 属性 11：总重量计算正确性
*对于任何*清单，总重量应该等于所有物品的（重量 × 数量）之和
**验证需求：3.1**

### 属性 12：基础重量排除规则
*对于任何*清单，基础重量应该等于总重量减去所有消耗品和穿戴品的重量贡献
**验证需求：3.2**

### 属性 13：装备类型变更触发重算
*对于任何*清单中的装备，改变装备的类型标志（is_consumable 或 is_worn）后，总重量和基础重量应该立即反映新的分类
**验证需求：3.3**

### 属性 14：重量显示格式化
*对于任何*重量值（克），显示时应该转换为千克并保留两位小数（例如 2500g → "2.50 kg"）
**验证需求：3.4**

### 属性 15：负重率颜色映射
*对于任何*清单，当负重率 < 50% 时应返回绿色，当 50% ≤ 负重率 < 80% 时应返回黄色，当负重率 ≥ 80% 时应返回红色
**验证需求：4.1, 4.2, 4.3**

### 属性 16：级联操作事务一致性
*对于任何*涉及多个数据修改的操作（如删除装备影响多个清单），要么所有修改都成功，要么所有修改都回滚，不应出现部分成功的状态
**验证需求：5.3, 8.5**

### 属性 17：写入失败重试机制
*对于任何*数据写入操作，如果首次失败，系统应该自动重试一次，如果两次都失败则应该通知用户
**验证需求：5.5**

### 属性 18：背包策略变更触发负重率重算
*对于任何*清单，更改背包策略后，负重率应该基于新策略的重量上限重新计算
**验证需求：6.3**

### 属性 19：背包选项显示格式
*对于任何*背包策略，显示时应该包含容量（升）和重量上限（千克）
**验证需求：6.4**

### 属性 20：删除操作确认流程
*对于任何*删除操作（装备或清单），在实际执行删除前应该调用确认对话框
**验证需求：7.3, 8.1**

### 属性 21：清单删除确认包含名称
*对于任何*清单删除操作，确认对话框应该包含被删除清单的名称
**验证需求：8.2**

### 属性 22：数据库错误处理
*对于任何*数据库操作错误，系统应该记录错误日志并向用户显示友好的错误消息
**验证需求：8.4**

### 属性 23：使用次数递增
*对于任何*装备，当标记为已打包时，使用次数应该增加 1
**验证需求：9.1**

### 属性 24：保养提醒触发
*对于任何*设置了保养阈值的装备，当使用次数达到或超过阈值时，应该触发保养提醒
**验证需求：9.2**

### 属性 25：保养操作重置
*对于任何*装备，执行保养操作后，使用次数应该重置为 0，且保养日期应该更新为当前时间
**验证需求：9.4**

## 错误处理

### 错误类型与处理策略

#### 1. 数据验证错误
- **场景**: 用户输入无效数据（如负重量、空名称）
- **处理**: 
  - 在 UI 层进行前置验证，显示即时错误提示
  - 在业务逻辑层进行二次验证，抛出 `ValidationError`
  - 不写入数据库，保持当前状态

#### 2. 数据库操作错误
- **场景**: IndexedDB 写入失败、配额超限、事务冲突
- **处理**:
  - 捕获 Dexie.js 异常
  - 自动重试一次（针对临时性错误）
  - 记录错误到 console
  - 显示用户友好的错误消息（如"保存失败，请重试"）
  - 保持 UI 状态不变，允许用户重新操作

#### 3. 数据一致性错误
- **场景**: 级联删除失败、事务部分成功
- **处理**:
  - 使用 Dexie.js 事务（`db.transaction()`）确保原子性
  - 事务失败时自动回滚
  - 通知用户操作失败，建议刷新页面

#### 4. 浏览器兼容性错误
- **场景**: IndexedDB 不可用、微信浏览器限制
- **处理**:
  - 应用启动时检测 IndexedDB 支持
  - 不支持时显示降级提示："您的浏览器不支持本地存储，请使用现代浏览器"
  - 提供导出数据功能作为备选方案

### 错误边界

在 Vue 3 中使用 `app.config.errorHandler` 捕获全局错误：

```typescript
app.config.errorHandler = (err, instance, info) => {
  console.error('Global error:', err, info);
  // 显示全局错误提示
  showErrorToast('应用遇到错误，请刷新页面');
};
```

## 测试策略

### 单元测试

使用 **Vitest** 作为测试框架，针对以下模块编写单元测试：

#### 1. 数据访问层测试
- 测试 `GearRepository` 和 `KitRepository` 的 CRUD 操作
- 使用内存数据库或 Mock Dexie.js
- 示例测试用例：
  - 创建装备后能够查询到
  - 删除装备后查询返回 undefined
  - 更新装备后属性正确变更

#### 2. 业务逻辑测试
- 测试 `useWeightCalculator` 的计算逻辑
- 测试边界条件（如空清单、负重率超过 100%）
- 示例测试用例：
  - 空清单的总重量为 0
  - 只有消耗品的清单基础重量为 0
  - 负重率 = 总重量 / 背包上限

#### 3. 工具函数测试
- 测试重量格式化函数
- 测试 UUID 生成函数
- 测试颜色映射函数

### 属性测试（Property-Based Testing）

使用 **fast-check** 库进行属性测试，每个属性测试至少运行 **100 次迭代**。

#### 测试库选择
- **库名**: fast-check
- **原因**: 专为 JavaScript/TypeScript 设计，与 Vitest 集成良好，支持复杂数据生成

#### 属性测试标注规范
每个属性测试必须使用以下格式标注：
```typescript
// **Feature: packlight-gear-manager, Property 1: 装备创建往返一致性**
test('property: gear creation round-trip', () => {
  fc.assert(fc.asyncProperty(
    gearArbitrary(),
    async (gear) => {
      const created = await gearRepo.create(gear);
      const retrieved = await gearRepo.getById(created.id);
      expect(retrieved).toEqual(created);
    }
  ), { numRuns: 100 });
});
```

#### 生成器（Arbitraries）设计

```typescript
// 装备生成器
const gearArbitrary = () => fc.record({
  name: fc.string({ minLength: 1, maxLength: 50 }),
  weight_g: fc.integer({ min: 1, max: 50000 }),
  category: fc.constantFrom('shelter', 'sleep', 'cook', 'clothing', 'other'),
  is_consumable: fc.boolean(),
  is_worn: fc.boolean()
}).filter(g => !(g.is_consumable && g.is_worn)); // 约束：不能同时为消耗品和穿戴品

// 清单生成器
const kitArbitrary = () => fc.record({
  name: fc.string({ minLength: 1, maxLength: 100 }),
  backpack_type: fc.constantFrom(1, 2, 3),
  items: fc.array(kitItemArbitrary(), { maxLength: 20 })
});
```

#### 核心属性测试列表

1. **属性 1**: 装备创建往返一致性（验证需求 1.1, 5.1）
2. **属性 4**: 装备删除级联一致性（验证需求 1.4, 8.3）
3. **属性 8**: 清单物品去重累加（验证需求 2.3）
4. **属性 11**: 总重量计算正确性（验证需求 3.1）
5. **属性 12**: 基础重量排除规则（验证需求 3.2）
6. **属性 15**: 负重率颜色映射（验证需求 4.1, 4.2, 4.3）
7. **属性 16**: 级联操作事务一致性（验证需求 5.3, 8.5）

### 集成测试

使用 **Playwright** 或 **Cypress** 进行端到端测试：

- 测试完整的用户流程（创建装备 → 创建清单 → 添加物品 → 查看仪表盘）
- 测试数据持久化（刷新页面后数据仍存在）
- 测试微信浏览器兼容性

### 测试覆盖率目标

- 业务逻辑层：90% 以上
- 数据访问层：80% 以上
- UI 组件：60% 以上（主要测试交互逻辑）

## 性能考虑

### 数据库查询优化

1. **索引策略**:
   - `gear` 表：在 `category` 字段建立索引，支持按分类筛选
   - `kits` 表：在 `created_at` 字段建立索引，支持按时间排序

2. **批量操作**:
   - 使用 `bulkAdd()` 批量插入装备
   - 使用 `bulkDelete()` 批量删除

3. **懒加载**:
   - 装备库列表采用虚拟滚动（如使用 `vue-virtual-scroller`）
   - 清单列表按需加载，不一次性加载所有清单

### 响应式性能

1. **计算属性缓存**:
   - 重量计算使用 Vue 的 `computed`，自动缓存结果
   - 只有依赖的装备或清单变化时才重新计算

2. **防抖与节流**:
   - 搜索输入使用防抖（300ms）
   - 滚动事件使用节流（100ms）

3. **组件懒加载**:
   - 使用 Vue 的 `defineAsyncComponent` 懒加载弹窗组件
   - 减少初始加载体积

### 内存管理

- 及时清理不再使用的响应式引用
- 避免在组件中存储大量数据，优先从数据库按需查询
- 使用 `onUnmounted` 钩子清理事件监听器

## 安全考虑

### 数据验证

1. **输入验证**:
   - 装备名称：非空，长度 1-50 字符
   - 重量：必须 > 0，最大 50000g（50kg）
   - 数量：必须 >= 1，最大 999

2. **类型约束**:
   - 使用 TypeScript 严格模式
   - 运行时验证关键数据类型

### XSS 防护

- Vue 3 默认转义所有插值内容
- 避免使用 `v-html`，如需使用则先进行 sanitize

### 数据隔离

- IndexedDB 数据按域名隔离，不同网站无法访问
- 不存储敏感信息（本应用无需用户认证）

## 部署与构建

### 构建配置

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    target: 'es2015', // 兼容较旧的移动浏览器
    minify: 'terser',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor': ['vue', 'dexie'],
        }
      }
    }
  },
  server: {
    host: '0.0.0.0', // 允许局域网访问，便于手机测试
    port: 5173
  }
});
```

### PWA 支持（可选）

使用 `vite-plugin-pwa` 将应用转换为 PWA：

- 支持离线访问
- 可添加到主屏幕
- 提供更接近原生应用的体验

### 部署方式

- **静态托管**: Vercel, Netlify, GitHub Pages
- **CDN 加速**: 使用 CDN 分发静态资源
- **HTTPS**: 必须使用 HTTPS（IndexedDB 在某些浏览器的 HTTP 环境下受限）

## 未来扩展

### 第一阶段后的可能功能

1. **装备分类筛选**: 按"睡眠系统"、"炊具"等分类查看
2. **清单模板**: 保存常用清单作为模板，快速创建新清单
3. **数据导出**: 导出为 JSON 或 CSV，便于备份和分享
4. **长图分享**: 使用 html2canvas 生成清单海报
5. **多语言支持**: 国际化（i18n）
6. **云同步**: 可选的云端备份功能（需要后端支持）

### 技术债务管理

- 定期重构复杂组件
- 保持依赖库更新
- 监控 bundle 大小，避免膨胀
