# PackLight 项目配置说明

## 技术栈

本项目已完成以下技术栈的配置：

### 核心框架
- **Vue 3** - 使用 Composition API
- **TypeScript** - 启用严格模式
- **Vite** - 构建工具（使用 rolldown-vite）

### 状态管理与数据库
- **Pinia** - Vue 3 状态管理库
- **Dexie.js** - IndexedDB 封装库，用于本地数据持久化

### UI 样式
- **Tailwind CSS v4** - 实用优先的 CSS 框架
- **多巴胺色彩系统** - 自定义高饱和度色彩配置

### 测试框架
- **Vitest** - 单元测试框架
- **fast-check** - 属性测试（Property-Based Testing）库
- **jsdom** - DOM 环境模拟

## 构建配置

### Vite 配置特性
- **目标环境**: ES2015（兼容较旧的移动浏览器）
- **代码压缩**: Terser
- **代码分割**: 自动将 Vue、Dexie、Pinia 打包到 vendor chunk
- **开发服务器**: 监听 0.0.0.0:5173，支持局域网访问

### TypeScript 配置
- 启用严格模式（`strict: true`）
- 未使用的局部变量检查
- 未使用的参数检查
- Switch 语句完整性检查

## 多巴胺色彩系统

项目配置了以下自定义颜色：

```css
--color-dopamine-green: #4ADE80    /* 舒适区 - 薄荷绿 */
--color-dopamine-yellow: #FACC15   /* 警戒区 - 柠檬黄 */
--color-dopamine-red: #EF4444      /* 危险区 - 糖果红 */
--color-dopamine-purple: #8B5CF6   /* 强调色 - 电光紫 */
--color-dopamine-blue: #3B82F6     /* 辅助色 - 天空蓝 */
--color-dopamine-pink: #EC4899     /* 点缀色 - 樱花粉 */
```

## 可用脚本

```bash
# 开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览生产构建
npm run preview

# 运行测试（单次）
npm test

# 运行测试（监听模式）
npm run test:watch

# 运行测试（UI 界面）
npm run test:ui
```

## 项目结构

```
packpack/
├── src/
│   ├── main.ts          # 应用入口，已配置 Pinia
│   ├── App.vue          # 根组件
│   ├── style.css        # 全局样式（Tailwind CSS）
│   └── setup.test.ts    # 测试配置验证
├── tailwind.config.js   # Tailwind CSS 配置
├── postcss.config.js    # PostCSS 配置
├── vite.config.ts       # Vite 构建配置
├── vitest.config.ts     # Vitest 测试配置
└── tsconfig.app.json    # TypeScript 配置
```

## 验证安装

运行以下命令验证配置是否正确：

```bash
# 验证测试框架
npm test

# 验证构建
npm run build
```

两个命令都应该成功执行，无错误。

## 下一步

项目初始化已完成，可以开始实现以下功能：
1. 数据库层（Dexie.js repositories）
2. Pinia stores（状态管理）
3. Vue 组件（UI 界面）
4. 属性测试（Property-Based Tests）
