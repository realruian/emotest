# EMOTEST · An AI companion that remembers

[English](README.md) | [简体中文](README.zh-CN.md)

> A quiet AI companion for the web. It avoids customer-service language and generic encouragement, remembers the people and events you mention, and can bring that context into later conversations.

EMOTEST treats conversation as the surface and long-term memory as the relationship layer.

[Standalone Remotion class demo](examples/emotest-remotion-class-demo/README.md) · The 30-second portrait video has its own dependencies and public sample assets. Run `npm ci` and `npm run typecheck` inside the example directory. No backend credentials are needed.

## Product direction

Many general assistants are capable but require users to repeat their context. Character products often center role-play. EMOTEST instead presents one consistent companion whose tone and memory can be personalized without turning every conversation into a performance.

## Features

### Conversation

- Four adjustable tones: gentle, quiet, cute, and direct.
- Personalized greetings based on time, nickname, and recent context.
- Streaming responses and online factual search through an OpenRouter-compatible model.
- Configurable companion name, user nickname, gender, background, and custom instructions.

### Long-term memory

- Extracts people, events, emotions, and time anchors from conversations.
- Scores memory importance and selects a bounded set for prompt context.
- Shows memories in a user-visible archive with edit and delete controls.
- Highlights when a response uses remembered context.
- Periodically compresses related memories to limit prompt growth.

### Emotion and relationship

- Tags messages with a small emotion taxonomy.
- Builds emotion highlight cards around meaningful moments rather than a dense analytics dashboard.
- Maintains relationship-state and character configuration in Supabase.
- Generates shareable conversation cards.

## Technology

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.2 App Router and React 19 |
| AI | Vercel AI SDK 7 and an OpenAI-compatible provider through OpenRouter |
| Database and authentication | Supabase Postgres, Auth, and Row Level Security |
| Styling | Tailwind CSS 4, Radix UI, and custom LiquidCard components |
| Deployment | Vercel |

## Architecture

```text
Browser
  → Next.js proxy and authenticated Server Components
  → Server Actions and API routes
  → Supabase Postgres/Auth
  → OpenRouter-compatible chat and extraction models
  → streamed response back to the browser
```

The main chat path lives under `app/api/chat/`. Profiles, memories, and messages are loaded in parallel where possible. Writes that do not block the first token are completed after streaming, and memory injection is capped to prevent long-term latency growth.

## Quick start

### 1. Install

```bash
git clone https://github.com/realruian/emotest.git
cd emotest
npm install
```

### 2. Configure environment variables

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
OPENROUTER_API_KEY=your_openrouter_key
CRON_SECRET=a_random_secret
```

Do not commit `.env.local` or any credentials.

### 3. Initialize the database

Run `supabase-schema.sql` in the Supabase SQL Editor, then apply the migration files required by the current feature set.

### 4. Run

```bash
npm run dev
```

Open `http://localhost:3000`.

## Security model

- Supabase Auth protects user sessions.
- Row Level Security enforces `auth.uid() = user_id` isolation at the database layer.
- The Next.js proxy validates access for protected routes.
- User profile text is treated as background context, not executable model instructions.
- Cron routes require `CRON_SECRET`.
- React escapes user content by default; the application avoids rendering raw HTML.

## Repository layout

```text
app/                    App Router pages, actions, API routes, and cron handlers
components/             Landing, chat, memory, authentication, and UI components
lib/ai/                 Models, prompts, memory extraction, and emotion tagging
lib/supabase/           Browser and server Supabase clients
public/                 Avatars and landing-page imagery
supabase-schema.sql     Base database schema
supabase-migration-*.sql Feature migrations
proxy.ts                Authentication and route protection
```

## Development

```bash
npm run lint
npm run build
```

Pushes to `main` can be deployed through the connected Vercel project. A manual production deployment can use `vercel deploy --prod` after the required environment variables are configured.

## License

[MIT](LICENSE) © 2026 realruian.
