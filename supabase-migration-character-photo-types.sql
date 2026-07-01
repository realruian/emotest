-- =============================================
-- EMOTEST 角色照片类型 / 照片历史 migration
-- 在 Supabase Dashboard → SQL Editor 中执行
-- 第 4 步：先跑第 3 步“角色身份参考照”，再跑本文件
-- 可重复跑；用于区分自拍、美甲、吃饭、发型背面、生活快照等照片类型
-- =============================================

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

CREATE INDEX IF NOT EXISTS character_photo_profiles_user_id
  ON public.character_photo_profiles (user_id);

CREATE INDEX IF NOT EXISTS character_photo_history_user_character_created_at
  ON public.character_photo_history (user_id, character_id, created_at DESC);

CREATE INDEX IF NOT EXISTS character_photo_history_user_type_created_at
  ON public.character_photo_history (user_id, photo_type, created_at DESC);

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

ALTER TABLE public.character_photo_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_photo_history ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'character_photo_profiles'
      AND policyname = 'character_photo_profiles_self'
  ) THEN
    CREATE POLICY "character_photo_profiles_self" ON public.character_photo_profiles
      FOR ALL USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'ai_character_photos_self'
  ) THEN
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
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'character_photo_history'
      AND policyname = 'character_photo_history_self'
  ) THEN
    CREATE POLICY "character_photo_history_self" ON public.character_photo_history
      FOR ALL USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
