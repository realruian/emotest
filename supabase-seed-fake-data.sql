-- =============================================
-- EMOTEST 假数据生成器（看情绪图效果用）
-- 在 Supabase Dashboard → SQL Editor 中执行
--
-- 假数据特征：
--   所有假 content / title 末尾追加一个零宽空格 chr(8203)，
--   用户看不见，但 SQL 可精准识别，清理时不会伤到真实数据。
-- =============================================

-- ─── 步骤 1（先跑这一句，确认 user_id 取到）───
-- SELECT id, email FROM auth.users WHERE email = 'your-email@example.com';
-- 应该返回一行你的 user。如果不是，把下面所有 email 替换成你的。


-- ─── 步骤 2：插入 17 条假记忆（覆盖 fact / event / state，分布在过去 30 天）───
WITH me AS (
  SELECT id FROM auth.users WHERE email = 'your-email@example.com'
)
INSERT INTO public.memories
  (user_id, title, summary, source_quote, memory_type, importance, created_at, updated_at)
SELECT
  me.id, title || chr(8203), summary, source_quote, memory_type, importance,
  NOW() - (days_ago || ' days')::interval,
  NOW() - (days_ago || ' days')::interval
FROM me, (VALUES
  -- ── fact（核心事实，无时间感）──
  ('女朋友小雨',     '女朋友叫小雨，是设计师，已经在一起 3 年',  '我跟小雨在一起 3 年了',  'fact',  10, 28),
  ('在上海做产品经理','在上海工作，职位是产品经理',                NULL,                       'fact',  9,  27),
  ('老家成都',       '老家在成都，喜欢吃辣',                       NULL,                       'fact',  8,  25),
  ('养了一只橘猫毛球','养了一只橘猫，名字叫毛球，2 岁',             '毛球今天又把猫粮打翻了',   'fact',  8,  20),
  ('复旦计算机毕业', '本科在复旦读计算机',                         NULL,                       'fact',  9,  18),
  -- ── state（当前状态，近期产生）──
  ('最近压力大失眠', '最近工作压力大，经常睡不着',                 '又是凌晨三点',             'state', 8,  6),
  ('在追《繁花》',   '最近在追王家卫的《繁花》',                   NULL,                       'state', 5,  9),
  ('备战晋升答辩',   '在准备晋升答辩，下个月公布',                 NULL,                       'state', 7,  4),
  ('戒咖啡两周',     '为了改善睡眠，戒咖啡两周了',                 NULL,                       'state', 6,  10),
  -- ── event（过去发生的一次性事件）──
  ('和小雨吵架',     '因为忘了纪念日跟小雨吵了一架，已经道歉',     '她哭了我也很难受',         'event', 7,  25),
  ('回成都看父母',   '抽周末回成都看了爸妈，待了两天',             NULL,                       'event', 6,  22),
  ('项目终于发版了', '负责的项目熬了两个月终于发版',               NULL,                       'event', 6,  18),
  ('跟老朋友吃饭',   '和大学室友聚餐聊到凌晨',                     NULL,                       'event', 5,  15),
  ('升职面试通过',   '晋升答辩面试通过了，等正式通知',             '太激动了',                 'event', 8,  10),
  ('周末爬山看日出', '周末去爬山看日出，挺安静的',                 NULL,                       'event', 5,  7),
  ('感冒发烧',       '感冒发烧躺了一天，今天好多了',               NULL,                       'event', 6,  3),
  ('被领导表扬',     '被领导在周会上当众表扬了',                   NULL,                       'event', 6,  1)
) AS m(title, summary, source_quote, memory_type, importance, days_ago);


-- ─── 步骤 3：插入 30 天 × ~8 条/天 的假用户消息（带情绪标签）───
WITH me AS (
  SELECT id FROM auth.users WHERE email = 'your-email@example.com'
),
templates(emotion, content) AS (
  VALUES
    -- happy（约 22%，主要在好事发生的日子）
    ('happy',   '今天和小雨吃饭，她做的咖喱挺好吃'),
    ('happy',   '毛球今天会自己开抽屉了哈哈'),
    ('happy',   '老板说我做的方案很好'),
    ('happy',   '终于把那本书看完了，挺爽'),
    ('happy',   '今天天气真好，骑车上班'),
    -- calm（约 30%，日常基调）
    ('calm',    '今天没什么特别的，就上班'),
    ('calm',    '在家看书，挺安静的'),
    ('calm',    '点了外卖，刚吃完'),
    ('calm',    '陪小雨逛了个超市'),
    ('calm',    '在做晚饭，番茄鸡蛋面'),
    ('calm',    '在地铁上'),
    -- sad（约 15%）
    ('sad',     '想成都的烧烤了'),
    ('sad',     '今天和小雨拌嘴了，有点闷'),
    ('sad',     '看到一只流浪猫，心里不太舒服'),
    ('sad',     '感觉自己最近什么都做不好'),
    -- anxious（约 18%，主要集中在备战期）
    ('anxious', '明天要做汇报，紧张'),
    ('anxious', '晋升答辩准备得不太够，有点慌'),
    ('anxious', '老板今天皱眉头，是不是哪里没做好'),
    ('anxious', '又失眠了，明天还有早会'),
    ('anxious', '这周排了好多事，有点喘不过来'),
    -- angry（约 5%）
    ('angry',   '同事又把活推给我了'),
    ('angry',   '通勤路上被插队，烦'),
    -- neutral（约 10%，简短回应）
    ('neutral', '嗯'),
    ('neutral', '在'),
    ('neutral', '收到')
)
INSERT INTO public.messages (user_id, role, content, emotion, created_at)
SELECT
  me.id,
  'user',
  t.content || chr(8203),  -- 末尾追加零宽空格做标记
  t.emotion,
  /* 30 天内随机时间，每天分布 4-12 条 */
  NOW()
    - ((d.day_idx || ' days')::interval)
    + ((random() * 14 + 7) || ' hours')::interval  -- 早 7 点到晚 9 点之间
    + ((random() * 60) || ' minutes')::interval
FROM me,
     generate_series(0, 29) AS d(day_idx),
     generate_series(1, 4 + (random() * 8)::int) AS s(slot),
     LATERAL (SELECT emotion, content FROM templates ORDER BY random() LIMIT 1) AS t;


-- ─── 步骤 4：验证插入成功 ───
-- 看记忆按类型分布：
-- SELECT memory_type, count(*), avg(importance)::numeric(4,1) AS avg_imp
-- FROM public.memories
-- WHERE user_id = (SELECT id FROM auth.users WHERE email = 'your-email@example.com')
--   AND title LIKE '%' || chr(8203) || '%'
-- GROUP BY memory_type;

-- 看情绪每日聚合：
-- SELECT day, emotion, cnt FROM public.user_emotion_daily
-- WHERE user_id = (SELECT id FROM auth.users WHERE email = 'your-email@example.com')
-- ORDER BY day DESC, cnt DESC;


-- =============================================
-- 清理：只删假数据，不动真实记录
-- 假数据特征：title / content 末尾有零宽空格 chr(8203)
-- =============================================

-- DELETE FROM public.memories
-- WHERE user_id = (SELECT id FROM auth.users WHERE email = 'your-email@example.com')
--   AND title LIKE '%' || chr(8203) || '%';

-- DELETE FROM public.messages
-- WHERE user_id = (SELECT id FROM auth.users WHERE email = 'your-email@example.com')
--   AND content LIKE '%' || chr(8203) || '%';
