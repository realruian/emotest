'use client'

import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { toPng } from 'html-to-image'
import { toast } from 'sonner'

interface Props {
  url: string
  onClose: () => void
}

/**
 * 分享卡片弹层：竖版海报样式，含 slogan + 二维码 + 品牌字，
 * 可点击「保存图片」下载为 PNG（4:5 高分辨率，适合朋友圈/小红书/IM 分享）
 */
export function ShareCard({ url, onClose }: Props) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [downloading, setDownloading] = useState(false)

  /* 生成二维码 data URL */
  useEffect(() => {
    QRCode.toDataURL(url, {
      margin: 0,
      width: 320,
      color: { dark: '#2C2C2C', light: '#00000000' },
      errorCorrectionLevel: 'M',
    })
      .then(setQrDataUrl)
      .catch((e) => {
        console.error('[ShareCard] 二维码生成失败:', e)
        toast.error('二维码生成失败')
      })
  }, [url])

  /* ESC 关闭 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  /* 把卡片转成 PNG 下载。pixelRatio 3 让 1080×1350 输出更清晰 */
  async function handleSave() {
    if (!cardRef.current) return
    setDownloading(true)
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: '#FBF5F2',
      })
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `emotest-${Date.now()}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      toast.success('已保存到下载')
    } catch (e) {
      console.error('[ShareCard] 导出 PNG 失败:', e)
      toast.error('保存失败，请重试')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm px-4 py-8 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-[360px] flex-col items-center gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 卡片本体（导出范围）：4:5 竖版海报 */}
        <div
          ref={cardRef}
          className="relative w-full overflow-hidden rounded-[2rem] shadow-[0_24px_60px_rgba(0,0,0,0.25)]"
          style={{ aspectRatio: '4 / 5' }}
        >
          {/* 底色 + mesh 渐变（静态版，避免导出时 CSS 变量动画不稳定） */}
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: '#FBF5F2',
              backgroundImage: [
                'radial-gradient(ellipse 75% 90% at 12% 65%, rgba(244, 188, 170, 0.95) 0%, rgba(244, 188, 170, 0) 55%)',
                'radial-gradient(ellipse 70% 80% at 88% 55%, rgba(180, 215, 200, 0.85) 0%, rgba(180, 215, 200, 0) 55%)',
                'radial-gradient(ellipse 90% 100% at 55% 22%, rgba(200, 185, 220, 0.80) 0%, rgba(200, 185, 220, 0) 60%)',
              ].join(', '),
            }}
          />

          {/* 内容层 */}
          <div className="relative flex h-full flex-col items-center justify-between px-7 py-9 text-text">
            {/* 顶部品牌字 */}
            <span className="select-none text-[10px] font-medium tracking-[0.5em] text-text/55">
              E M O T E S T
            </span>

            {/* 主标语 + 副文案：拉开字号、字重、颜色三重对比让主次清晰 */}
            <div className="flex flex-col items-center text-center">
              <h2
                className="text-[22px] font-semibold leading-[1.35] tracking-tight text-text"
                style={{ textWrap: 'balance' as never }}
              >
                找一个
                <br />
                会记得你说过的话的朋友
              </h2>
              <p
                className="mt-6 text-[11px] font-normal leading-relaxed text-text/45"
                style={{ textWrap: 'balance' as never }}
              >
                沉静、温柔，
                <br />
                像一个值得信任的老朋友。
              </p>
            </div>

            {/* 二维码 + 副提示 */}
            <div className="flex flex-col items-center gap-3">
              <div className="rounded-2xl bg-white/85 p-3 ring-1 ring-inset ring-black/5 shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="EMOTEST 二维码"
                    className="h-[100px] w-[100px]"
                  />
                ) : (
                  <div className="h-[100px] w-[100px] animate-pulse rounded-md bg-black/5" />
                )}
              </div>
              <p className="text-[11px] tracking-[0.2em] text-text/55">
                扫码 · 开始你的陪伴
              </p>
            </div>
          </div>
        </div>

        {/* 操作区 */}
        <div className="flex w-full gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-full bg-white/80 backdrop-blur-sm px-5 py-3 text-sm text-text/80 ring-1 ring-inset ring-black/10 transition-colors duration-micro hover:bg-white hover:text-text"
          >
            关闭
          </button>
          <button
            onClick={handleSave}
            disabled={downloading || !qrDataUrl}
            className="flex-1 rounded-full bg-[#3D3E4C] px-5 py-3 text-sm font-medium text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-all duration-micro hover:opacity-90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {downloading ? '生成中…' : '保存图片'}
          </button>
        </div>
      </div>
    </div>
  )
}
