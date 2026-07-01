-- =============================================
-- EMOTEST 多角色 / 会话列表 migration
-- 在 Supabase Dashboard → SQL Editor 中执行
-- 可重复跑；旧消息和旧记忆会回填到默认角色
-- =============================================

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

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS character_id UUID REFERENCES public.ai_characters(id) ON DELETE CASCADE;

ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS character_id UUID REFERENCES public.ai_characters(id) ON DELETE CASCADE;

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

CREATE UNIQUE INDEX IF NOT EXISTS ai_characters_one_default_per_user
  ON public.ai_characters (user_id)
  WHERE is_default;

CREATE INDEX IF NOT EXISTS ai_characters_user_sort
  ON public.ai_characters (user_id, sort_order ASC, created_at ASC);

CREATE INDEX IF NOT EXISTS messages_user_character_created_at
  ON public.messages (user_id, character_id, created_at DESC);

CREATE INDEX IF NOT EXISTS memories_user_character_created_at
  ON public.memories (user_id, character_id, created_at DESC);

ALTER TABLE public.ai_characters ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'ai_characters'
      AND policyname = 'ai_characters_self'
  ) THEN
    CREATE POLICY "ai_characters_self" ON public.ai_characters
      FOR ALL USING (auth.uid() = user_id);
  END IF;
END $$;
