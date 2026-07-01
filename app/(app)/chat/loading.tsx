function CharacterRowSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div className="corner-smooth flex min-h-[72px] items-center gap-3 rounded-[1.375rem] px-2.5 py-2">
      <div
        className="corner-smooth h-12 w-12 shrink-0 animate-pulse rounded-[1.35rem] bg-white/60"
        style={{ animationDelay: `${delay}ms` }}
      />
      <div className="min-w-0 flex-1 space-y-2">
        <div
          className="corner-smooth h-3.5 w-24 animate-pulse rounded-xl bg-text/10"
          style={{ animationDelay: `${delay}ms` }}
        />
        <div
          className="corner-smooth h-3 w-40 animate-pulse rounded-xl bg-text/5"
          style={{ animationDelay: `${delay + 80}ms` }}
        />
      </div>
      <div
        className="corner-smooth h-9 w-9 shrink-0 animate-pulse rounded-[1.125rem] bg-white/45"
        style={{ animationDelay: `${delay + 120}ms` }}
      />
    </div>
  )
}

export default function ChatListLoading() {
  return (
    <div
      data-chat-shell
      className="relative flex h-full flex-col overflow-hidden bg-[linear-gradient(180deg,rgba(255,255,255,0.16),rgba(255,255,255,0.02)),rgba(238,238,238,0.18)]"
    >
      <header className="grid h-[66px] shrink-0 grid-cols-[3rem_minmax(0,1fr)_3rem] items-center border-b border-white/35 bg-white/35 px-3 backdrop-blur-[26px] supports-[backdrop-filter]:bg-white/30">
        <div />
        <div className="mx-auto space-y-2">
          <div className="corner-smooth h-4 w-12 animate-pulse rounded-xl bg-text/10" />
          <div className="corner-smooth h-2.5 w-28 animate-pulse rounded-xl bg-text/5" />
        </div>
        <div className="corner-smooth h-10 w-10 animate-pulse rounded-[1.25rem] bg-white/45" />
      </header>

      <div className="chat-scroll flex-1 overflow-y-auto px-4 pb-4 pt-2">
        <CharacterRowSkeleton />
        <CharacterRowSkeleton delay={90} />
        <CharacterRowSkeleton delay={180} />
      </div>
    </div>
  )
}
