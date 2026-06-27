/* Auth 区域 layout：全屏居中，白色卡片浮于渐变背景之上 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-3xl bg-surface p-8 shadow-[0_2px_32px_rgba(0,0,0,0.07)]">
        {children}
      </div>
    </div>
  )
}
