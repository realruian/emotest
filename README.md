# EMOTEST

一个基于大语言模型的 AI 情感陪伴 Web 应用。AI 伴侣会记住你们之间的重要时刻，并在对话中自然地提起。

## 功能

- **AI 对话** — 流式响应，对话历史跨会话持久保存
- **长期记忆** — 每隔几轮对话自动提炼关键信息，写入记忆档案
- **记忆档案** — 查看、编辑、删除 AI 记住的事
- **个性化配置** — 自定义 AI 名字、你的昵称、是否开启自动记忆
- **账号管理** — 邮箱注册登录，支持删除账号

## 技术栈

| 层 | 选型 |
|---|---|
| 框架 | Next.js 15 App Router |
| AI SDK | Vercel AI SDK v4 (`ai` + `@ai-sdk/react`) |
| 数据库 / Auth | Supabase (PostgreSQL + Row Level Security) |
| 样式 | Tailwind CSS v4 |
| UI 组件 | Radix UI (shadcn/ui) |
| 语言模型 | 通过 `lib/ai/model.ts` 配置，兼容 OpenAI 格式 |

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

# AI 模型（兼容 OpenAI 格式的任意 API）
AI_API_KEY=your_api_key
AI_BASE_URL=https://api.openai.com/v1   # 可替换为其他兼容端点
AI_MODEL=gpt-4o
AI_EXTRACT_MODEL=gpt-4o-mini            # 用于记忆提炼的轻量模型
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
│   ├── (app)/              # 登录后的主应用
│   │   ├── chat/           # 聊天页
│   │   ├── memory/         # 记忆档案页
│   │   └── settings/       # 设置页
│   ├── (auth)/             # 登录注册页
│   ├── api/chat/           # 流式 AI 对话 API
│   └── actions/            # Server Actions（记忆 CRUD）
├── components/
│   ├── chat/               # 聊天界面组件
│   ├── memory/             # 记忆档案组件
│   └── ui/                 # 基础 UI 组件（shadcn/ui）
└── lib/
    ├── ai/                 # 模型配置 + 提示词
    ├── supabase/           # Supabase 客户端
    └── types.ts            # 共享类型
```

## 数据库表结构

详见 `supabase-schema.sql`，主要包含：

- `user_profiles` — 用户配置（AI 名字、昵称、是否开启记忆）
- `messages` — 聊天记录（用于记忆提炼时读取上下文）
- `memories` — AI 记忆条目

所有表均启用 Row Level Security，用户只能访问自己的数据。

## 环境变量说明

| 变量 | 必填 | 说明 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase 匿名密钥 |
| `AI_API_KEY` | ✅ | AI 服务 API Key |
| `AI_BASE_URL` | ✅ | AI 服务端点（OpenAI 格式） |
| `AI_MODEL` | ✅ | 主对话模型 ID |
| `AI_EXTRACT_MODEL` | ✅ | 记忆提炼模型 ID（可与主模型相同） |
