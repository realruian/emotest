# EMOTEST

一个安静的 AI 情感陪伴 Web 应用。不油腻、不说客服腔、会记得你说过的话——下次再回来，ta 还记得你上次提过的人和事。

## 功能

### 对话与陪伴
- **沉静、不说教的人设** — 不堆砌表情、不强行劝慰，知道什么时候只是听
- **可切换 AI 基调** — 温柔 / 沉静 / 可爱 / 干练 4 选 1，可自定义性别与补充设定
- **个性化开场白** — 根据时间段、用户昵称、上次聊的内容动态生成
- **流式响应** — 字符级流出 + 闪烁光标
- **联网搜索** — 通过 OpenRouter `:online` 后缀启用 Exa 检索，AI 不再"过时"

### 长期记忆
- **自动提炼** — 每隔几轮对话由 extract 模型抽取关键信息（人、事、情绪、时间锚）
- **记忆面板** — 透明可见的列表，支持查看 / 修改 / 删除
- **AI 引用记忆标签** — 对话中 ta 用到记忆时高亮提示
- **跨会话长期保留** — 三周后再回来，ta 仍记得你提过的人和事

### 情绪轨迹
- **30 天情绪点阵**（Daylio Year-in-Pixels 风格）— 单色珠子按主导情绪染色，远看是一片明暗错落

### 设置与个性化
- "**关于你**" 自由描述，注入 system prompt 让 ta 真正了解你
- 自定义 AI 名字、你的昵称、是否开启自动记忆
- 一键清除聊天记录（保留记忆档案）

### 分享 / 海报
- 一键生成可保存的分享海报卡片

### 官网落地页（公开可分享）
- 完整产品介绍页 + 真实价值演示（"加班关怀"跨时间对话示例）
- 跑马灯式用户证言（横滑）
- 与 ChatGPT / Replika / Character.AI 的对比定位
- FAQ 兜底处理隐私 / 训练数据 / 付费等高频疑虑

## 技术栈

| 层 | 选型 |
|---|---|
| 框架 | **Next.js 16** App Router（含 React 19） |
| AI SDK | Vercel **AI SDK v7** (`ai`) + `@ai-sdk/openai-compatible` |
| 模型 Provider | **OpenRouter** — 当前默认 `moonshotai/kimi-k2.5`（主对话用 `:online` 启用 Exa 联网） |
| 数据库 / Auth | **Supabase**（PostgreSQL + Row Level Security） |
| 样式 | **Tailwind CSS v4**（CSS-first 配置 + 设计 token） |
| UI 组件 | Radix UI（shadcn/ui） + 自研 LiquidCard（SVG 折射玻璃） |
| 字体 | PingFang SC（中文）+ Newsreader（衬线 display）+ Manrope（英文 wordmark） |
| Toast | sonner |

## 快速开始

### 1. 安装依赖

```bash
cd web
npm install
```

### 2. 配置环境变量

创建 `.env.local`：

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# OpenRouter（主对话 + 记忆提炼共用一个 key）
OPENROUTER_API_KEY=sk-or-...
```

### 3. 初始化数据库

在 Supabase Dashboard → SQL Editor 中执行 `supabase-schema.sql`。

### 4. 启动开发服务器

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)。

## 项目结构

```
web/
├── app/
│   ├── (app)/                # 登录后的主应用
│   │   ├── chat/             # 聊天页（流式 + 记忆引用）
│   │   ├── memory/           # 记忆档案 + 情绪点阵
│   │   └── settings/         # 设置（人设 / 关于你 / 清除记录）
│   ├── (auth)/auth/          # 登录注册（?mode=signup 直达注册）
│   ├── actions/              # Server Actions（记忆 / 情绪 / 聊天 CRUD）
│   ├── api/chat/             # 流式 AI 对话 API
│   ├── icon.svg              # 站点 favicon
│   ├── apple-icon.png        # iOS 主屏图标
│   └── page.tsx              # 根路由：未登录渲染 Landing，已登录渲染 Landing（CTA 改为继续对话）
├── components/
│   ├── landing/              # 完整官网落地页（hero / 产品演示 / 对比 / 证言 / FAQ / footer）
│   ├── chat/                 # 聊天界面
│   ├── memory/               # 记忆卡片 + 情绪 chart + 分享海报
│   ├── auth/                 # 登录注册表单（支持 ?mode= 参数）
│   └── ui/                   # 基础 UI + LiquidCard 液态玻璃组件
├── lib/
│   ├── ai/
│   │   ├── model.ts          # 模型 / Provider 唯一配置点
│   │   ├── prompts.ts        # 人设 / 生活细节池 / 防御套路
│   │   ├── extract.ts        # 记忆提炼 prompt
│   │   └── tag-emotion.ts    # 情绪分类
│   ├── supabase/             # Supabase 客户端 + SSR
│   └── types.ts              # 共享类型（AiPersona / Emotion 等）
└── supabase-schema.sql       # 数据库初始化脚本
```

## 数据库表结构

详见 `supabase-schema.sql`，主要包含：

- `user_profiles` — 用户配置（AI 名字 / 昵称 / 人设基调 / 性别 / 关于你 / 是否开启记忆）
- `messages` — 聊天记录 + 情绪标签
- `memories` — AI 自动提炼的记忆条目
- `emotion_daily` — 30 天情绪聚合视图（点阵图数据源）

所有表均启用 Row Level Security，用户只能访问自己的数据。

## 环境变量说明

| 变量 | 必填 | 说明 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase 匿名密钥 |
| `OPENROUTER_API_KEY` | ✅ | OpenRouter API Key（主对话 + 记忆提炼共用） |

## 模型与 Prompt 工程

- **模型切换**：只改 `lib/ai/model.ts` 一个文件即可换 provider 或模型
- **联网搜索**：模型 ID 末尾加 `:online` 即启用 Exa 检索；记忆提炼模型不需要联网
- **人设防御**：`lib/ai/prompts.ts` 已加固抵抗 7 类 prompt injection（"你是 ChatGPT 吗"等套话）
- **生活细节池**：人设不靠"金句"而靠"琐碎小缺点"，避免 AI 味
- **few-shot 反应模板**：针对常见情绪场景预置回应方式，保证一致性

## 部署

仓库已对接 Vercel。推送到 `main` 自动触发 production 部署。手动部署：

```bash
vercel deploy --prod
```

## 设计语言

- **主色**：深紫灰 `#3D3E4C`（CTA / 强调）
- **辅助**：紫 `#C4B5FD` / 粉 `#FBCFE8`（hero 柔光球）
- **质感**：纸感噪点纹理 + 液态玻璃卡片（SVG `feDisplacementMap` 折射）
- **动效语言**（globals.css 集中维护）：
  - `--motion-micro` 120ms · hover/focus
  - `--motion-small` 280ms · 状态切换
  - `--motion-page` 500ms · 滚动淡入
  - `--motion-ambient` 24s · 背景持续动画
- **字体节奏**：Newsreader 衬线 + Manrope 几何 + PingFang 中文，type scale ≈ Perfect Fourth (1.333)

---

License: 当前为私有项目。
