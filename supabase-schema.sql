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

-- AI 角色 / 联系人表
-- 一个用户可以创建多个 AI 角色；每个角色拥有独立聊天记录和记忆。
CREATE TABLE IF NOT EXISTS public.ai_characters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '小梦',
  ai_persona TEXT NOT NULL DEFAULT 'gentle' CHECK (ai_persona IN ('gentle','calm','lively','crisp')),
  ai_gender TEXT NOT NULL DEFAULT 'unspecified' CHECK (ai_gender IN ('male','female','unspecified')),
  ai_custom_prompt TEXT DEFAULT '',
  avatar_color TEXT NOT NULL DEFAULT '#9B8EC4',
  is_default BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 聊天消息表
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id UUID REFERENCES public.ai_characters(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS character_id UUID REFERENCES public.ai_characters(id) ON DELETE CASCADE;

-- 长期记忆表
CREATE TABLE IF NOT EXISTS public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id UUID REFERENCES public.ai_characters(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  source_quote TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS character_id UUID REFERENCES public.ai_characters(id) ON DELETE CASCADE;

-- 旧数据回填：把既有单角色配置迁成默认角色，并把旧消息/记忆挂到该角色。
INSERT INTO public.ai_characters (
  user_id,
  name,
  ai_persona,
  ai_gender,
  ai_custom_prompt,
  avatar_color,
  is_default,
  sort_order
)
SELECT
  p.id,
  COALESCE(NULLIF(p.ai_name, ''), '小梦'),
  COALESCE(NULLIF(p.ai_persona, ''), 'gentle'),
  COALESCE(NULLIF(p.ai_gender, ''), 'unspecified'),
  COALESCE(p.ai_custom_prompt, ''),
  '#9B8EC4',
  true,
  0
FROM public.user_profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.ai_characters c WHERE c.user_id = p.id
);

UPDATE public.messages m
SET character_id = c.id
FROM public.ai_characters c
WHERE m.user_id = c.user_id
  AND c.is_default = true
  AND m.character_id IS NULL;

UPDATE public.memories m
SET character_id = c.id
FROM public.ai_characters c
WHERE m.user_id = c.user_id
  AND c.is_default = true
  AND m.character_id IS NULL;

-- ─── 索引 ───
CREATE UNIQUE INDEX IF NOT EXISTS ai_characters_one_default_per_user
  ON public.ai_characters (user_id)
  WHERE is_default;
CREATE INDEX IF NOT EXISTS ai_characters_user_sort
  ON public.ai_characters (user_id, sort_order ASC, created_at ASC);
CREATE INDEX IF NOT EXISTS messages_user_id_created_at ON public.messages (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS messages_user_character_created_at
  ON public.messages (user_id, character_id, created_at DESC);
CREATE INDEX IF NOT EXISTS memories_user_id_created_at ON public.memories (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS memories_user_character_created_at
  ON public.memories (user_id, character_id, created_at DESC);

-- ─── Row Level Security ───
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

-- user_profiles：用户只能读写自己的行
CREATE POLICY "user_profiles_self" ON public.user_profiles
  FOR ALL USING (auth.uid() = id);

-- ai_characters：用户只能读写自己的 AI 角色
CREATE POLICY "ai_characters_self" ON public.ai_characters
  FOR ALL USING (auth.uid() = user_id);

-- messages：用户只能读写自己的行
CREATE POLICY "messages_self" ON public.messages
  FOR ALL USING (auth.uid() = user_id);

-- memories：用户只能读写自己的行
CREATE POLICY "memories_self" ON public.memories
  FOR ALL USING (auth.uid() = user_id);
