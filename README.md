# RemindMe

[English](#english) | [中文](#中文)

---

<a name="english"></a>
## English

A Chrome extension for managing reminders and todos with flexible scheduling options.

### Features

- **Multiple Reminder Types**
  - Fixed time - Set a specific date and time
  - Relative time - Remind after a delay (5min, 15min, 1hour, etc.)
  - Recurring - Daily, weekly, or monthly schedules

- **Todo Management**
  - Priority levels (High, Medium, Low)
  - Tags for organization
  - Active and past todos view

- **Notifications**
  - System popup notifications
  - Sound alerts
  - Badge count for due reminders
  - Snooze and complete actions

- **Internationalization**
  - English (en-US)
  - Chinese (zh-CN)

- **Theme Support**
  - Light / Dark / System

### Tech Stack

- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite with CRXJS plugin
- **State Management**: Zustand
- **Styling**: Tailwind CSS
- **i18n**: react-i18next
- **Date Handling**: Day.js

### Project Structure

```
src/
├── background/          # Service Worker modules
│   ├── index.ts         # Event listeners entry
│   ├── alarm-manager.ts # Chrome alarms scheduling
│   ├── badge-manager.ts # Extension badge updates
│   ├── context-menu.ts  # Right-click menu
│   ├── notification-handler.ts
│   ├── offscreen-manager.ts
│   ├── reminder-checker.ts
│   └── constants.ts
├── components/          # React components
├── hooks/               # Custom React hooks
├── i18n/                # Internationalization
├── offscreen/           # Offscreen document for audio
├── options/             # Options page
├── popup/               # Popup UI
├── storage/             # Chrome storage wrapper
├── store/               # Zustand stores
├── types/               # TypeScript types
└── utils/               # Utility functions
```

### Development

#### Prerequisites

- Node.js 18+
- npm or pnpm

#### Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Type check
npm run typecheck

# Lint
npm run lint
```

#### Load Extension in Chrome

1. Run `npm run build`
2. Open `chrome://extensions`
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select the `dist` folder

### Architecture

#### Reminder System

The extension uses a hybrid approach for precise timing:

- **Chrome Alarms** - For reminders > 5 minutes away (resource efficient)
- **Offscreen Timers** - For reminders < 5 minutes away (precise timing)
- **Backup Check** - Periodic 1-minute scan as fallback

#### Storage

- Uses `chrome.storage.sync` for cross-device sync
- Debounced writes to prevent excessive API calls
- Maximum 200 todos with size warnings

### License

MIT

---

<a name="中文"></a>
## 中文

一个支持灵活提醒方式的 Chrome 待办事项扩展。

### 功能特性

- **多种提醒类型**
  - 固定时间 - 设置具体的日期和时间
  - 相对时间 - 延迟提醒（5分钟、15分钟、1小时等）
  - 周期提醒 - 每天、每周或每月

- **待办管理**
  - 优先级（高、中、低）
  - 标签分类
  - 进行中和已完成视图

- **通知功能**
  - 系统弹窗通知
  - 声音提醒
  - 图标角标显示待办数量
  - 稍后提醒和完成操作

- **国际化**
  - 英文 (en-US)
  - 中文 (zh-CN)

- **主题支持**
  - 浅色 / 深色 / 跟随系统

### 技术栈

- **框架**: React 18 + TypeScript
- **构建工具**: Vite + CRXJS 插件
- **状态管理**: Zustand
- **样式**: Tailwind CSS
- **国际化**: react-i18next
- **日期处理**: Day.js

### 项目结构

```
src/
├── background/          # Service Worker 模块
│   ├── index.ts         # 事件监听入口
│   ├── alarm-manager.ts # Chrome 闹钟调度
│   ├── badge-manager.ts # 扩展图标角标
│   ├── context-menu.ts  # 右键菜单
│   ├── notification-handler.ts
│   ├── offscreen-manager.ts
│   ├── reminder-checker.ts
│   └── constants.ts
├── components/          # React 组件
├── hooks/               # 自定义 Hooks
├── i18n/                # 国际化配置
├── offscreen/           # 离屏文档（用于音频播放）
├── options/             # 设置页面
├── popup/               # 弹窗界面
├── storage/             # Chrome 存储封装
├── store/               # Zustand 状态管理
├── types/               # TypeScript 类型定义
└── utils/               # 工具函数
```

### 开发指南

#### 环境要求

- Node.js 18+
- npm 或 pnpm

#### 安装与运行

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 类型检查
npm run typecheck

# 代码检查
npm run lint
```

#### 在 Chrome 中加载扩展

1. 运行 `npm run build`
2. 打开 `chrome://extensions`
3. 开启「开发者模式」
4. 点击「加载已解压的扩展程序」
5. 选择 `dist` 文件夹

### 架构设计

#### 提醒系统

扩展采用混合方案实现精准计时：

- **Chrome Alarms** - 用于 > 5 分钟的提醒（节省资源）
- **离屏定时器** - 用于 < 5 分钟的提醒（精准计时）
- **备用检查** - 每分钟周期性扫描作为兜底

#### 存储

- 使用 `chrome.storage.sync` 实现跨设备同步
- 防抖写入避免频繁 API 调用
- 最多支持 200 条待办，超限预警

### 许可证

MIT
