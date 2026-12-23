import React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { LiquidMetalButton } from "@/components/ui/liquid-metal-button"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/90 text-sm font-bold text-gray-100 whitespace-nowrap transition-all outline-none select-none hover:border-orange-500/50 hover:shadow-[0_0_20px_rgba(249,115,22,0.35)] active:scale-95 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 shadow-lg",
  {
    variants: {
      variant: {
        default: "bg-gradient-to-b from-gray-900 to-black text-white border-gray-800 hover:border-orange-500/60 hover:text-white",
        outline:
          "border-gray-700/80 bg-black/60 text-gray-200 hover:bg-gray-900 hover:text-white hover:border-orange-400/50",
        secondary:
          "bg-gray-800/80 text-gray-100 hover:bg-gray-700 hover:text-white border-gray-700",
        ghost:
          "border-transparent bg-transparent hover:bg-white/10 hover:text-white shadow-none",
        destructive:
          "bg-red-950/80 border-red-500/40 text-red-300 hover:bg-red-900 hover:text-white hover:border-red-500 shadow-red-500/20",
        link: "text-orange-400 underline-offset-4 hover:underline border-none shadow-none bg-transparent",
      },
      size: {
        default:
          "h-10 gap-2 px-5 py-2 text-xs sm:text-sm",
        xs: "h-7 gap-1 rounded-full px-3 text-xs",
        sm: "h-8 gap-1.5 rounded-full px-4 text-xs",
        lg: "h-12 gap-2.5 rounded-full px-7 text-sm sm:text-base font-extrabold",
        icon: "size-10 rounded-full p-0 flex items-center justify-center",
        "icon-xs": "size-7 rounded-full p-0 flex items-center justify-center",
        "icon-sm": "size-8 rounded-full p-0 flex items-center justify-center",
        "icon-lg": "size-12 rounded-full p-0 flex items-center justify-center",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  children,
  useShader = false,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants> & { useShader?: boolean }) {
  if (useShader) {
    return (
      <LiquidMetalButton className={className} {...(props as any)}>
        {children}
      </LiquidMetalButton>
    )
  }

  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {children}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants, LiquidMetalButton }
