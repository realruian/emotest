# 下一步开发交接

更新时间：2026-07-02

## 当前已完成

- 聊天界面已改成微信式聊天窗口，并同步到产品主聊天页。
- AI 角色照片生成已接入 OpenRouter 的 `openai/gpt-image-2`。
- 已支持多种生活照片类型：正脸自拍、美甲/手部、吃饭 POV、头发背影、桌面生活、穿搭镜照。
- 已加角色身份参考照逻辑：第一次成功生成正脸自拍后，会作为后续人脸一致性的参考。
- 已加照片持久化：生成图会存到 Supabase Storage，重新进入聊天后仍能看到。
- 已加隐藏照片上下文：AI 能知道自己刚刚发过什么图，避免“刚发了又说没拍”。
- 已加后台聊天任务：生成过程中返回角色页再进入，不会轻易打断。
- 已优化角色列表同步状态，减少每次返回都显示“正在同步信息”。

## 明天优先做的功能

目标：让 AI 发照片时自动判断当前时间和聊天上下文，照片不能跳戏。

关键场景：

- 晚上不能生成白天阳光、户外强日照的照片。
- 刚说在家，下一张不能突然变成外面/商场/咖啡店，除非文字先交代“我出门了”。
- “再来一张”必须沿用上一张照片的人物、地点、时间段和活动，不要说“今天没拍”。
- “你在干嘛”不一定每次发图，但关系好、场景自然时可以文字后补一张。
- 照片不只自拍，也可以是吃的东西、美甲、头发背影、桌面、试衣镜等。

## 推荐实现方案

新增一个照片场景状态层，服务端最终决定是否发图、发什么图、用什么场景。

### 1. 新 SQL

建议新增第六步迁移文件：

`supabase-migration-photo-scene-state.sql`

并复制到下载目录，命名为：

`6-第六步-照片时间和场景连续性.sql`

建议新增表：

`character_photo_scene_states`

字段建议：

- `user_id`
- `character_id`
- `last_scene_id`
- `last_photo_type`
- `location_scope`
- `activity_key`
- `continuity_group`
- `time_bucket`
- `activity_started_at`
- `activity_expires_at`
- `last_photo_at`
- `updated_at`

同时扩展 `character_photo_history`：

- `time_bucket`
- `location_scope`
- `activity_key`
- `continuity_group`
- `activity_started_at`
- `activity_expires_at`
- `trigger_type`
- `decision_reason`

记得同步更新 `supabase-schema.sql`。

### 2. 新增照片决策模块

建议新增：

`lib/ai/photo-scene-state.ts`

主要职责：

- 根据用户时区计算时间段：早晨 / 中午 / 下午 / 晚上 / 深夜。
- 读取最近照片状态。
- 判断用户意图：明确要图、间接关心、延续上一张、催促索取、普通聊天。
- 过滤不符合当前时间的场景。
- 在有效期内优先保持同一个地点和活动。
- 输出：是否发图、照片类型、场景、原因、是否需要先文字铺垫。

### 3. 扩展场景配置

重点改：

`lib/ai/life-photo-scenes.ts`

给每个场景补充：

- `timeBuckets`
- `locationScope`
- `activityKey`
- `continuityGroup`
- `lighting`
- `durationMinutes`

示例：

- `home_evening_food`：晚上 / 家里 / 准备吃饭 / 暖光 / 90 分钟
- `home_late_bed_selfie`：深夜 / 家里 / 床边 / 暗光或暖光 / 120 分钟
- `nail_salon_afternoon`：下午 / 美甲店 / 做美甲 / 室内自然光 / 120 分钟

### 4. 改图片接口

重点改：

`app/api/chat/image/route.ts`

建议让服务端成为照片场景选择的唯一可信来源：

- 前端可以传 `photoType` 和用户消息。
- 服务端读取 `character_photo_scene_states` 和最近聊天。
- 服务端决定最终 `photoType`、场景和 prompt。
- 成功生成后写入 `character_photo_history` 和 `character_photo_scene_states`。

### 5. 改 prompt

重点改：

`lib/ai/selfie-image-prompt.ts`

把时间、地点、光线、活动写成硬约束，例如：

- 当前时间段是晚上。
- 必须是室内弱光或暖光。
- 不要出现白天阳光、蓝天、户外强日照。
- 地点仍然是家里，除非聊天里明确说已经出门。

## 需要注意的风险

- 不要只靠前端判断是否发照片；否则返回/重进聊天后状态容易不一致。
- 不要让“照片类型”和“场景”分离，例如 food 图却生成自拍。
- 不要让 prompt 只写“真实自拍感”，还必须写死时间、地点、光线、活动。
- 不要把隐藏照片上下文显示在记忆、角色预览、聊天 UI 里。
- 涉及 SQL 后，必须让用户先在 Supabase 跑完第六步，再测试。

## 验证命令

代码改完后运行：

```bash
npx tsc --noEmit
npm run lint
npm run build
```

已知 lint 可能仍有一个历史警告：

`components/layout/share-card.tsx` 使用 `<img>`。

