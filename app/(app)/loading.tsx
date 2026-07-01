/*
 * (app) 段的 loading UI。
 *
 * 作用：点击导航到 /chat /memory /settings 时，浏览器不再卡在原地等 server
 * 返回新 HTML——Next.js 会立即把这里的内容塞进父 layout 的 <LiquidCard>，
 * 让用户看到瞬时反馈。等真正的 page.tsx 渲染完后，React 再无缝替换进去。
 */
export default function AppLoading() {
  return (
    <div className="flex h-full w-full flex-col">
      {/* 顶部模拟 header 占位 */}
      <div className="flex items-center justify-between border-b border-border px-6 py-5">
        <div className="corner-smooth h-4 w-24 animate-pulse rounded-xl bg-text/10" />
        <div className="corner-smooth h-3 w-20 animate-pulse rounded-xl bg-text/5" />
      </div>
      {/* 主体三行骨架，柔和呼吸 */}
      <div className="flex flex-1 flex-col gap-3 p-6">
        <div className="corner-smooth h-3 w-3/4 animate-pulse rounded-xl bg-text/10" />
        <div className="corner-smooth h-3 w-2/3 animate-pulse rounded-xl bg-text/10 [animation-delay:120ms]" />
        <div className="corner-smooth h-3 w-1/2 animate-pulse rounded-xl bg-text/10 [animation-delay:240ms]" />
      </div>
    </div>
  )
}
