-- =============================================
-- EMOTEST 记忆架构升级 + 情绪轨迹 migration
-- 在 Supabase Dashboard → SQL Editor 中执行
-- 全部用 IF NOT EXISTS / OR REPLACE，可以重复跑
-- =============================================

-- ─── 1. 启用 pgvector 扩展（语义检索基础） ───
CREATE EXTENSION IF NOT EXISTS vector;

-- ─── 2. memories 表：加 importance + memory_type + embedding ───

-- 重要性评分（1-10），低分记忆不进 system prompt，避免污染
ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS importance INT NOT NULL DEFAULT 5
  CHECK (importance BETWEEN 1 AND 10);

-- 记忆类型分层：
--   fact  = 长期事实（住上海、做产品经理、女朋友叫小敏）
--   event = 一次性事件（昨天吃了川菜、今早睡过头）
--   state = 当前状态（最近工作压力大、在追这部剧）
ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS memory_type TEXT NOT NULL DEFAULT 'fact'
  CHECK (memory_type IN ('fact', 'event', 'state'));

-- 语义检索向量。1536 维对应 OpenAI text-embedding-3-small。
-- 如果后期换 embedding provider 维度不同，重建这列 + 索引 + RPC。
ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- HNSW 索引：余弦距离的近似最近邻，单条查询 < 10ms
CREATE INDEX IF NOT EXISTS memories_embedding_hnsw
  ON public.memories
  USING hnsw (embedding vector_cosine_ops);

-- 按类型 + 重要性过滤的二级索引（list 页排序、归并 cron 用得到）
CREATE INDEX IF NOT EXISTS memories_user_type_importance
  ON public.memories (user_id, memory_type, importance DESC, created_at DESC);

-- ─── 3. messages 表：加情绪标签 ───

-- 单条用户消息的情绪倾向：
--   happy / calm / sad / anxious / angry / neutral
-- 异步打标（流结束后另起 server action），不阻塞回复。
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS emotion TEXT
  CHECK (emotion IN ('happy', 'calm', 'sad', 'anxious', 'angry', 'neutral'));

-- 情绪轨迹查询索引（带 WHERE 过滤避免大量 NULL 行扫描）
CREATE INDEX IF NOT EXISTS messages_user_emotion_time
  ON public.messages (user_id, created_at DESC)
  WHERE emotion IS NOT NULL;

-- ─── 4. 语义检索 RPC：按当前对话内容找最相关记忆 ───

CREATE OR REPLACE FUNCTION public.match_memories(
  p_user_id UUID,
  query_embedding vector(1536),
  match_count INT DEFAULT 30,
  min_similarity FLOAT DEFAULT 0.0
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  summary TEXT,
  memory_type TEXT,
  importance INT,
  similarity FLOAT
)
LANGUAGE sql STABLE
SECURITY INVOKER
AS $$
  SELECT
    m.id,
    m.title,
    m.summary,
    m.memory_type,
    m.importance,
    1 - (m.embedding <=> query_embedding) AS similarity
  FROM public.memories m
  WHERE m.user_id = p_user_id
    AND m.embedding IS NOT NULL
    AND 1 - (m.embedding <=> query_embedding) >= min_similarity
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- ─── 5. 情绪每日聚合视图（前端折线图直接 select 这个） ───

CREATE OR REPLACE VIEW public.user_emotion_daily AS
SELECT
  user_id,
  date_trunc('day', created_at)::DATE AS day,
  emotion,
  COUNT(*) AS cnt
FROM public.messages
WHERE role = 'user' AND emotion IS NOT NULL
GROUP BY user_id, day, emotion;

-- 视图沿用底层 messages 表的 RLS（SECURITY INVOKER 默认行为）
ALTER VIEW public.user_emotion_daily SET (security_invoker = true);

-- ─── 完成 ───
-- 验证：
--   SELECT column_name, data_type FROM information_schema.columns
--     WHERE table_schema='public' AND table_name='memories';
--   SELECT column_name FROM information_schema.columns
--     WHERE table_schema='public' AND table_name='messages' AND column_name='emotion';
--   SELECT extname FROM pg_extension WHERE extname='vector';
