import * as React from "react"
import { cn } from "@/lib/utils"

export type LabelProps = React.ComponentPropsWithoutRef<"label">;

export function Label({ className, ...props }: LabelProps) {
  return (
    <label
      className={cn(
        "text-sm font-semibold text-foreground leading-none select-none disabled:opacity-50 transition-colors",
        className
      )}
      {...props}
    />
  )
}
