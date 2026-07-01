-- =============================================
-- EMOTEST 角色关系温度 / 主动互动 migration
-- 在 Supabase Dashboard → SQL Editor 中执行
-- 可重复跑；每个用户 × 角色维护一条关系状态
-- =============================================

CREATE TABLE IF NOT EXISTS public.character_relationship_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id UUID NOT NULL REFERENCES public.ai_characters(id) ON DELETE CASCADE,
  intimacy_score INT NOT NULL DEFAULT 0 CHECK (intimacy_score >= 0 AND intimacy_score <= 1000),
  trust_score INT NOT NULL DEFAULT 0 CHECK (trust_score >= 0 AND trust_score <= 1000),
  stage TEXT NOT NULL DEFAULT 'stranger' CHECK (stage IN ('stranger','familiar','trusted','close','favored')),
  message_count INT NOT NULL DEFAULT 0,
  positive_event_count INT NOT NULL DEFAULT 0,
  boundary_event_count INT NOT NULL DEFAULT 0,
  last_interaction_at TIMESTAMPTZ,
  last_proactive_at TIMESTAMPTZ,
  proactive_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, character_id)
);

CREATE TABLE IF NOT EXISTS public.relationship_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id UUID NOT NULL REFERENCES public.ai_characters(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'ordinary_chat',
      'user_care',
      'self_disclosure',
      'boundary_respected',
      'photo_request',
      'demanding_request',
      'unsafe_request'
    )
  ),
  intimacy_delta INT NOT NULL DEFAULT 0,
  trust_delta INT NOT NULL DEFAULT 0,
  reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.character_relationship_states (
  user_id,
  character_id,
  message_count,
  last_interaction_at
)
SELECT
  c.user_id,
  c.id,
  COALESCE(m.message_count, 0),
  m.last_interaction_at
FROM public.ai_characters c
LEFT JOIN (
  SELECT
    user_id,
    character_id,
    COUNT(*)::INT AS message_count,
    MAX(created_at) AS last_interaction_at
  FROM public.messages
  WHERE character_id IS NOT NULL
  GROUP BY user_id, character_id
) m
  ON m.user_id = c.user_id
  AND m.character_id = c.id
ON CONFLICT (user_id, character_id) DO NOTHING;

CREATE INDEX IF NOT EXISTS character_relationship_states_user_character
  ON public.character_relationship_states (user_id, character_id);

CREATE INDEX IF NOT EXISTS character_relationship_states_user_stage
  ON public.character_relationship_states (user_id, stage, updated_at DESC);

CREATE INDEX IF NOT EXISTS relationship_events_user_character_created_at
  ON public.relationship_events (user_id, character_id, created_at DESC);

ALTER TABLE public.character_relationship_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relationship_events ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'character_relationship_states'
      AND policyname = 'character_relationship_states_self'
  ) THEN
    CREATE POLICY "character_relationship_states_self" ON public.character_relationship_states
      FOR ALL USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'relationship_events'
      AND policyname = 'relationship_events_self'
  ) THEN
    CREATE POLICY "relationship_events_self" ON public.relationship_events
      FOR ALL USING (auth.uid() = user_id);
  END IF;
END $$;
