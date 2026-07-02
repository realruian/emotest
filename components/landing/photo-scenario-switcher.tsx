'use client'

import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import Image from 'next/image'
import { LiquidCard } from '@/components/ui/liquid-card'

type ScenarioKey = 'selfie' | 'life'

type ScenarioPhoto = {
  src: string
  alt: string
  label: string
}

type Scenario = {
  key: ScenarioKey
  tabLabel: string
  tag: string
  title: string
  desc: string
  userPrompt: string
  aiReply: string
  photo: ScenarioPhoto
  photoShape: 'portrait' | 'landscape'
}

const scenarios: Scenario[] = [
  {
    key: 'selfie',
    tabLabel: '自拍',
    tag: '自拍',
    title: '想看看她现在的样子',
    desc: '亲近到合适的时候，ta 可以发近照、窗边自拍或镜照；请求太急、太越界，也会拒绝。',
    userPrompt: '今天好累，突然想看看你现在的样子。',
    aiReply: '你这么突然啊……只给你看一眼，不许笑。',
    photo: {
      src: '/landing/lin-wan-selfie-window.jpg',
      alt: '林晚发来的窗边自拍',
      label: '窗边',
    },
    photoShape: 'portrait',
  },
  {
    key: 'life',
    tabLabel: '生活照',
    tag: '生活照',
    title: '想知道她正在做什么',
    desc: '对话聊到合适的地方，ta 会发来桌边、咖啡、夜晚翻书这些生活片段。',
    userPrompt: '你刚刚说还在桌边，能给我看看你在干嘛吗？',
    aiReply: '刚泡了杯热的，桌上还摊着没看完的书。给你看一眼。',
    photo: {
      src: '/landing/lin-wan-desk-life.jpg',
      alt: '林晚发来的桌边生活照',
      label: '桌边',
    },
    photoShape: 'landscape',
  },
]

export function PhotoScenarioSwitcher() {
  const [activeKey, setActiveKey] = useState<ScenarioKey>('selfie')
  const activeScenario = useMemo(
    () => scenarios.find((scenario) => scenario.key === activeKey) ?? scenarios[0],
    [activeKey]
  )

  return (
    <LiquidCard className="corner-smooth flex h-full rounded-[2rem] p-4 shadow-[0_12px_48px_rgba(0,0,0,0.08)] sm:p-5">
      <div className="flex w-full flex-col gap-4">
        <div className="flex flex-col gap-4 px-2 pt-2 sm:px-3 sm:pt-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-md">
              <span className="text-xs font-medium tracking-[0.3em] text-text/40">
                {activeScenario.tag}
              </span>
              <h3 className="mt-4 text-2xl font-semibold text-text">
                {activeScenario.title}
              </h3>
              <p className="mt-4 text-base text-muted leading-[1.75]">
                {activeScenario.desc}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="照片对话场景"
              className="corner-smooth grid grid-cols-2 rounded-full bg-white/50 p-1 ring-1 ring-text/5 sm:mt-8 sm:w-[13rem]"
            >
              {scenarios.map((scenario) => {
                const isActive = scenario.key === activeScenario.key
                return (
                  <button
                    key={scenario.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`photo-scenario-${scenario.key}`}
                    className={`corner-smooth rounded-full px-3 py-2 text-[12px] font-medium whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-cta text-white shadow-[0_3px_10px_rgba(0,0,0,0.10)]'
                        : 'text-text/55 hover:text-text'
                    }`}
                    onClick={() => setActiveKey(scenario.key)}
                  >
                    {scenario.tabLabel}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div
          id={`photo-scenario-${activeScenario.key}`}
          role="tabpanel"
          className="corner-smooth flex flex-col overflow-hidden rounded-[1.5rem] bg-white/35 ring-1 ring-text/5"
        >
          <div className="flex items-center justify-between gap-4 border-b border-text/5 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#9B8EC4]/25 text-sm font-semibold text-text ring-1 ring-white/60">
                晚
              </span>
              <div>
                <p className="text-[14px] font-semibold text-text">林晚</p>
                <p className="mt-0.5 text-[11px] text-muted">关系温度 72%</p>
              </div>
            </div>
            <span className="hidden text-[11px] text-text/35 sm:inline">
              分开记忆
            </span>
          </div>

          <div className="space-y-3 p-4 sm:p-5">
            <ScenarioBubble role="user">
              {activeScenario.userPrompt}
            </ScenarioBubble>
            <ScenarioBubble role="ai">
              {activeScenario.aiReply}
            </ScenarioBubble>
            <ScenarioPhotoMessage scenario={activeScenario} />
          </div>
        </div>
      </div>
    </LiquidCard>
  )
}

function ScenarioBubble({
  role,
  children,
}: {
  role: 'user' | 'ai'
  children: ReactNode
}) {
  const isUser = role === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`corner-smooth max-w-[86%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${
          isUser
            ? 'bg-cta text-white'
            : 'bg-white/75 text-text ring-1 ring-text/5'
        }`}
      >
        {children}
      </div>
    </div>
  )
}

function ScenarioPhotoMessage({ scenario }: { scenario: Scenario }) {
  const photoSize =
    scenario.photoShape === 'portrait'
      ? 'aspect-[3/4] w-[10.5rem] sm:w-[12rem]'
      : 'aspect-[4/3] w-[16rem] max-w-[70vw] sm:w-[18rem]'

  return (
    <div className="flex justify-start">
      <div className="corner-smooth overflow-hidden rounded-2xl bg-white/75 p-1.5 ring-1 ring-text/5">
        <div
          className={`relative overflow-hidden rounded-xl bg-[#EEE5DA] ring-1 ring-text/5 ${photoSize}`}
        >
          <Image
            src={scenario.photo.src}
            alt={scenario.photo.alt}
            fill
            sizes={
              scenario.photoShape === 'portrait'
                ? '(min-width: 640px) 192px, 168px'
                : '(min-width: 640px) 288px, 256px'
            }
            className="object-cover"
          />
        </div>
      </div>
    </div>
  )
}
