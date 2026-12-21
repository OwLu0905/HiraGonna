"use client"

import * as React from "react"

import { InkCanvas } from "@/components/writing/ink-canvas"
import { TraceGuide, useGuide } from "@/components/writing/trace-guide"
import { cn } from "@/lib/utils"

/**
 * A large writing box for one kana: 田字格 lines, an optional model glyph to
 * trace, and a stroke count. Give it a new key per kana, or to clear it.
 */
export function WritingPad({
  text,
  label,
  showGuide,
  className,
}: {
  /** The kana being practised (one glyph, or two for 拗音 like きゃ). */
  text: string
  label: string
  showGuide: boolean
  className?: string
}) {
  const [count, setCount] = React.useState(0)
  const { svgs, failed } = useGuide(text)
  const targetStrokes = svgs?.reduce((sum, svg) => sum + svg.strokeCount, 0)

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">{label}</span>
        <span
          className="text-xs text-muted-foreground tabular-nums"
          aria-live="polite"
        >
          {targetStrokes ? `${count} / ${targetStrokes} 筆` : `${count} 筆`}
        </span>
      </div>
      <div className="relative aspect-square w-full overflow-hidden rounded-lg border bg-card select-none [-webkit-touch-callout:none] [-webkit-user-select:none]">
        {/* 田字格 guide lines */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 size-full text-border"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d="M50 0V100M0 50H100"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
        </svg>
        {showGuide && svgs && <TraceGuide svgs={svgs} />}
        {showGuide && failed && (
          <p className="absolute inset-x-0 top-2 text-center text-xs text-muted-foreground">
            範本載入失敗，按重寫再試一次
          </p>
        )}
        <InkCanvas
          label={`${label}書寫區：寫 ${text}`}
          onStrokeCount={setCount}
        />
      </div>
    </div>
  )
}
