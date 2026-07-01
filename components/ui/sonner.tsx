"use client"

import {
  CircleCheck,
  Info,
  LoaderCircle,
  OctagonX,
  TriangleAlert,
} from "lucide-react"
import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

/**
 * 全局 Toast：浅色单主题，底部弹出，3 秒自动消失，同时只显示一条
 * 沿用产品调性：圆角胶囊、暖白底、柔阴影
 */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      position="bottom-center"
      duration={3000}
      visibleToasts={1}
      icons={{
        success: <CircleCheck className="h-4 w-4 text-[#5BA46F]" />,
        info: <Info className="h-4 w-4 text-text/60" />,
        warning: <TriangleAlert className="h-4 w-4 text-[#D8A24A]" />,
        error: <OctagonX className="h-4 w-4 text-danger" />,
        loading: <LoaderCircle className="h-4 w-4 animate-spin text-text/60" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "corner-smooth !rounded-full !bg-white/90 !backdrop-blur-md !text-text !border-0 !shadow-[0_8px_28px_rgba(0,0,0,0.10)] !ring-1 !ring-inset !ring-black/5",
          title: "!text-[14px] !font-medium",
          description: "!text-[13px] !text-muted",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
