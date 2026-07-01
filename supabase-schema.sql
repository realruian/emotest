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
  visual_profile TEXT DEFAULT '',
  identity_image_path TEXT,
  identity_image_generated_at TIMESTAMPTZ,
  avatar_color TEXT NOT NULL DEFAULT '#9B8EC4',
  is_default BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ai_characters
  ADD COLUMN IF NOT EXISTS visual_profile TEXT DEFAULT '';
ALTER TABLE public.ai_characters
  ADD COLUMN IF NOT EXISTS identity_image_path TEXT;
ALTER TABLE public.ai_characters
  ADD COLUMN IF NOT EXISTS identity_image_generated_at TIMESTAMPTZ;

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

-- 角色照片资料表：用于保存不同照片类型的参考信息。
CREATE TABLE IF NOT EXISTS public.character_photo_profiles (
  character_id UUID PRIMARY KEY REFERENCES public.ai_characters(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  face_reference_path TEXT,
  hand_reference_path TEXT,
  hair_reference_path TEXT,
  visual_profile TEXT DEFAULT '',
  last_photo_type TEXT CHECK (
    last_photo_type IN (
      'selfie_face',
      'nail_hand',
      'food_pov',
      'hair_back',
      'desk_life',
      'outfit_mirror'
    )
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 角色照片历史表：用于后续记录每次发图类型和场景。
CREATE TABLE IF NOT EXISTS public.character_photo_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id UUID NOT NULL REFERENCES public.ai_characters(id) ON DELETE CASCADE,
  photo_type TEXT NOT NULL CHECK (
    photo_type IN (
      'selfie_face',
      'nail_hand',
      'food_pov',
      'hair_back',
      'desk_life',
      'outfit_mirror'
    )
  ),
  scene_id TEXT,
  caption TEXT DEFAULT '',
  image_path TEXT,
  prompt_summary TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 聊天生成任务表：让文字回复脱离前端页面生命周期。
CREATE TABLE IF NOT EXISTS public.chat_generation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id UUID NOT NULL REFERENCES public.ai_characters(id) ON DELETE CASCADE,
  user_message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
  assistant_message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','completed','failed')),
  request_text TEXT NOT NULL DEFAULT '',
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

INSERT INTO public.character_photo_profiles (
  character_id,
  user_id,
  face_reference_path,
  visual_profile,
  created_at,
  updated_at
)
SELECT
  id,
  user_id,
  identity_image_path,
  COALESCE(visual_profile, ''),
  NOW(),
  NOW()
FROM public.ai_characters
ON CONFLICT (character_id) DO UPDATE
SET
  user_id = EXCLUDED.user_id,
  face_reference_path = COALESCE(public.character_photo_profiles.face_reference_path, EXCLUDED.face_reference_path),
  visual_profile = COALESCE(NULLIF(public.character_photo_profiles.visual_profile, ''), EXCLUDED.visual_profile),
  updated_at = NOW();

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
CREATE INDEX IF NOT EXISTS character_photo_profiles_user_id
  ON public.character_photo_profiles (user_id);
CREATE INDEX IF NOT EXISTS character_photo_history_user_character_created_at
  ON public.character_photo_history (user_id, character_id, created_at DESC);
CREATE INDEX IF NOT EXISTS character_photo_history_user_type_created_at
  ON public.character_photo_history (user_id, photo_type, created_at DESC);
CREATE INDEX IF NOT EXISTS chat_generation_jobs_user_character_status
  ON public.chat_generation_jobs (user_id, character_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS chat_generation_jobs_user_created_at
  ON public.chat_generation_jobs (user_id, created_at DESC);

-- ─── Row Level Security ───
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_photo_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_photo_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_generation_jobs ENABLE ROW LEVEL SECURITY;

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

-- character_photo_profiles：用户只能读写自己的角色照片资料
CREATE POLICY "character_photo_profiles_self" ON public.character_photo_profiles
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- character_photo_history：用户只能读写自己的角色照片历史
CREATE POLICY "character_photo_history_self" ON public.character_photo_history
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- chat_generation_jobs：用户只能读写自己的生成任务
CREATE POLICY "chat_generation_jobs_self" ON public.chat_generation_jobs
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── 角色身份参考图 Storage ───
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ai-character-identity',
  'ai-character-identity',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

CREATE POLICY "ai_character_identity_self" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'ai-character-identity'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'ai-character-identity'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ─── 角色聊天照片 Storage ───
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ai-character-photos',
  'ai-character-photos',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

CREATE POLICY "ai_character_photos_self" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'ai-character-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'ai-character-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
