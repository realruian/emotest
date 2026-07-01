-- =============================================
-- EMOTEST 角色身份参考照 migration
-- 在 Supabase Dashboard → SQL Editor 中执行
-- 可重复跑；执行后每个 AI 角色会保存一张身份参考图，用于后续照片保持同一张脸
-- =============================================

ALTER TABLE public.ai_characters
  ADD COLUMN IF NOT EXISTS visual_profile TEXT DEFAULT '';

ALTER TABLE public.ai_characters
  ADD COLUMN IF NOT EXISTS identity_image_path TEXT;

ALTER TABLE public.ai_characters
  ADD COLUMN IF NOT EXISTS identity_image_generated_at TIMESTAMPTZ;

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

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'ai_character_identity_self'
  ) THEN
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
  END IF;
END $$;
