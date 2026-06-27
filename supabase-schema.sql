-- =============================================
-- EMOTEST 数据库初始化脚本
-- 在 Supabase Dashboard → SQL Editor 中执行
-- =============================================

-- 用户扩展信息表
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname TEXT,
  ai_name TEXT NOT NULL DEFAULT '小敏',
  memory_enabled BOOLEAN NOT NULL DEFAULT true,
  about_me TEXT DEFAULT '',
  ai_persona TEXT NOT NULL DEFAULT 'gentle' CHECK (ai_persona IN ('gentle','calm','lively','crisp')),
  ai_gender TEXT NOT NULL DEFAULT 'unspecified' CHECK (ai_gender IN ('male','female','unspecified')),
  ai_custom_prompt TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 已部署的项目执行（一次性 ALTER 添加新列）
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS about_me TEXT DEFAULT '';
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS ai_persona TEXT NOT NULL DEFAULT 'gentle';
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS ai_gender TEXT NOT NULL DEFAULT 'unspecified';
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS ai_custom_prompt TEXT DEFAULT '';

-- 聊天消息表
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 长期记忆表
CREATE TABLE IF NOT EXISTS public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  source_quote TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── 索引 ───
CREATE INDEX IF NOT EXISTS messages_user_id_created_at ON public.messages (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS memories_user_id_created_at ON public.memories (user_id, created_at DESC);

-- ─── Row Level Security ───
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

-- user_profiles：用户只能读写自己的行
CREATE POLICY "user_profiles_self" ON public.user_profiles
  FOR ALL USING (auth.uid() = id);

-- messages：用户只能读写自己的行
CREATE POLICY "messages_self" ON public.messages
  FOR ALL USING (auth.uid() = user_id);

-- memories：用户只能读写自己的行
CREATE POLICY "memories_self" ON public.memories
  FOR ALL USING (auth.uid() = user_id);
