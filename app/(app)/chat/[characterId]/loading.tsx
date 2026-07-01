export default function CharacterChatLoading() {
  return (
    <div
      data-chat-shell
      className="relative flex h-full w-full flex-col overflow-hidden bg-[linear-gradient(180deg,rgba(255,255,255,0.16),rgba(255,255,255,0.02)),rgba(238,238,238,0.18)]"
    >
      <div className="grid h-[66px] shrink-0 grid-cols-[3rem_minmax(0,1fr)_3rem] items-center border-b border-white/35 bg-white/35 px-3 backdrop-blur-[26px] supports-[backdrop-filter]:bg-white/30">
        <div className="corner-smooth h-10 w-10 animate-pulse rounded-[1.25rem] bg-text/10" />
        <div className="mx-auto space-y-2">
          <div className="corner-smooth h-4 w-20 animate-pulse rounded-xl bg-text/10" />
          <div className="corner-smooth h-2.5 w-28 animate-pulse rounded-xl bg-text/5" />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-4 px-4 py-5">
        <div className="corner-smooth h-12 w-3/5 animate-pulse rounded-[1.375rem] bg-white/55" />
        <div className="corner-smooth ml-auto h-12 w-2/3 animate-pulse rounded-[1.375rem] bg-cta/20" />
        <div className="corner-smooth h-20 w-4/5 animate-pulse rounded-[1.375rem] bg-white/55" />
      </div>
      <div className="h-[61px] shrink-0 border-t border-white/35 bg-white/40" />
    </div>
  )
}
