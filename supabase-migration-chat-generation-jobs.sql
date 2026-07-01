-- =============================================
-- EMOTEST 聊天生成任务不中断 migration
-- 在 Supabase Dashboard → SQL Editor 中执行
-- 第 5 步：用于用户离开页面后，AI 文字回复仍能在服务端继续生成并写入消息
-- 可重复跑
-- =============================================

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

CREATE INDEX IF NOT EXISTS chat_generation_jobs_user_character_status
  ON public.chat_generation_jobs (user_id, character_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS chat_generation_jobs_user_created_at
  ON public.chat_generation_jobs (user_id, created_at DESC);

ALTER TABLE public.chat_generation_jobs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'chat_generation_jobs'
      AND policyname = 'chat_generation_jobs_self'
  ) THEN
    CREATE POLICY "chat_generation_jobs_self" ON public.chat_generation_jobs
      FOR ALL USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
