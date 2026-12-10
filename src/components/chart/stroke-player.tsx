"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, Play } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Stroke-order SVG for one glyph: public/strokes/<code point hex>.svg */
export function strokeSvgUrl(glyph: string): string {
  return `/strokes/${glyph.codePointAt(0)!.toString(16)}.svg`
}

interface StrokeSvg {
  markup: string
  strokeCount: number
}

const STROKES_SELECTOR = '[data-strokesvg="strokes"]'
const svgCache = new Map<string, Promise<StrokeSvg>>()

function loadStrokeSvg(glyph: string): Promise<StrokeSvg> {
  let promise = svgCache.get(glyph)
  if (!promise) {
    promise = fetch(strokeSvgUrl(glyph))
      .then((res) => {
        if (!res.ok) throw new Error(`No stroke data for ${glyph}`)
        return res.text()
      })
      .then((markup) => {
        const doc = new DOMParser().parseFromString(markup, "image/svg+xml")
        const strokeCount =
          doc.querySelector(STROKES_SELECTOR)?.children.length ?? 0
        return { markup, strokeCount }
      })
    promise.catch(() => svgCache.delete(glyph))
    svgCache.set(glyph, promise)
  }
  return promise
}

const SVG_NS = "http://www.w3.org/2000/svg"

/** Where a stroke begins: the first point of its (first) path. */
function strokeStart(stroke: SVGElement): [number, number] | null {
  const path = stroke.matches("path") ? stroke : stroke.querySelector("path")
  const match = path
    ?.getAttribute("d")
    ?.match(/^\s*[Mm]\s*(-?\d*\.?\d+)[\s,]*(-?\d*\.?\d+)/)
  return match ? [Number(match[1]), Number(match[2])] : null
}

/**
 * Stroke-number labels drawn on top of the glyph, one per stroke, at the
 * point where the stroke starts. Created once per inlined SVG.
 */
function ensureLabels(svg: SVGSVGElement, strokes: SVGElement[]): SVGTextElement[] {
  const existing = svg.querySelectorAll<SVGTextElement>("[data-stroke-label]")
  if (existing.length === strokes.length) return Array.from(existing)
  const layer = document.createElementNS(SVG_NS, "g")
  layer.setAttribute("aria-hidden", "true")
  const labels = strokes.map((stroke) => {
    const [x, y] = strokeStart(stroke) ?? [512, 512]
    const label = document.createElementNS(SVG_NS, "text")
    label.setAttribute("data-stroke-label", "")
    // Keep labels inside the 1024×1024 viewBox.
    label.setAttribute("x", String(Math.min(Math.max(x, 70), 954)))
    label.setAttribute("y", String(Math.min(Math.max(y, 70), 954)))
    layer.append(label)
    return label
  })
  svg.append(layer)
  return labels
}

/** What the strokes should show; a new `run` restarts the animation. */
interface Command {
  mode: "play" | "step"
  /** Step mode: strokes visible, counted from the first. */
  shown: number
  /** Step mode: draw the last visible stroke in (forward step). */
  animate: boolean
  run: number
}

/**
 * Draws a kana stroke by stroke. Opens on the grey outline; 播放 draws the
 * whole character and the arrows step through it one stroke at a time. Multi-glyph text (きゃ) is
 * treated as one sequence of strokes.
 */
export function StrokePlayer({
  text,
  label,
  className,
}: {
  text: string
  label?: string
  className?: string
}) {
  const glyphs = Array.from(text)
  const [svgs, setSvgs] = React.useState<StrokeSvg[] | null>(null)
  const [failed, setFailed] = React.useState(false)
  // Start still (outline only); drawing begins when the user asks for it.
  const [command, setCommand] = React.useState<Command>({
    mode: "step",
    shown: 0,
    animate: false,
    run: 0,
  })
  // Strokes finished so far during playback (counted from animationend).
  const [played, setPlayed] = React.useState(0)
  const stageRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    let cancelled = false
    Promise.all(Array.from(text).map(loadStrokeSvg)).then(
      (loaded) => !cancelled && setSvgs(loaded),
      () => !cancelled && setFailed(true)
    )
    return () => {
      cancelled = true
    }
  }, [text])

  const total = svgs?.reduce((sum, svg) => sum + svg.strokeCount, 0) ?? 0
  const current = command.mode === "play" ? played : command.shown

  React.useLayoutEffect(() => {
    const stage = stageRef.current
    if (!svgs || !stage) return
    const strokes: SVGElement[] = []
    const labels: SVGTextElement[] = []
    for (const svg of stage.querySelectorAll<SVGSVGElement>("svg")) {
      const group = svg.querySelector(STROKES_SELECTOR)
      if (!group) continue
      const glyphStrokes = Array.from(group.children) as SVGElement[]
      labels.push(...ensureLabels(svg, glyphStrokes))
      strokes.push(...glyphStrokes)
    }

    // Clear, then force a reflow so re-applied animations start over.
    for (const el of [...strokes, ...labels]) {
      el.removeAttribute("data-stroke-state")
      el.removeAttribute("data-stroke-current")
    }
    void stage.getBoundingClientRect()

    strokes.forEach((el, i) => {
      const label = labels[i]
      label.textContent = String(i + 1)
      if (command.mode === "play") {
        for (const node of [el, label]) {
          node.style.setProperty("--stroke-n", String(i))
          node.dataset.strokeState = "play"
        }
        return
      }
      if (i < command.shown - 1) {
        el.dataset.strokeState = "done"
      } else if (i === command.shown - 1) {
        el.dataset.strokeState = command.animate ? "draw" : "done"
        el.dataset.strokeCurrent = ""
        label.dataset.strokeCurrent = ""
      }
    })
  }, [svgs, command])

  const play = () => {
    setPlayed(0)
    setCommand((c) => ({ mode: "play", shown: 0, animate: false, run: c.run + 1 }))
  }
  const step = (delta: 1 | -1) => {
    const shown = Math.min(Math.max(current + delta, 0), total)
    setCommand((c) => ({ mode: "step", shown, animate: delta > 0, run: c.run + 1 }))
  }

  const size = glyphs.length > 1 ? "size-28 sm:size-36" : "size-40 sm:size-48"

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      {label && (
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
      )}
      <div
        ref={stageRef}
        role="img"
        aria-label={`${text} 的筆順`}
        className="stroke-player flex justify-center [--shadow:color-mix(in_oklch,var(--foreground)_12%,transparent)] [--stroke:var(--foreground)]"
        onAnimationEnd={(e) => {
          if (command.mode === "play" && e.animationName === "stroke-draw") {
            setPlayed((n) => Math.min(n + 1, total))
          }
        }}
      >
        {svgs
          ? svgs.map((svg, i) => (
              <div
                key={i}
                className={size}
                dangerouslySetInnerHTML={{ __html: svg.markup }}
              />
            ))
          : glyphs.map((glyph, i) => (
              <div
                key={i}
                className={cn(size, "flex items-center justify-center")}
              >
                {failed && (
                  <span lang="ja" className="font-kyokasho text-8xl text-muted-foreground/40">
                    {glyph}
                  </span>
                )}
              </div>
            ))}
      </div>
      {failed ? (
        <p className="text-xs text-muted-foreground">筆順資料載入失敗</p>
      ) : (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="上一筆"
            disabled={!svgs || current <= 0}
            onClick={() => step(-1)}
          >
            <ChevronLeft />
          </Button>
          <span
            aria-live="polite"
            className="min-w-16 text-center text-xs text-muted-foreground tabular-nums"
          >
            {svgs ? `${current} / ${total} 筆` : "載入中…"}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="下一筆"
            disabled={!svgs || current >= total}
            onClick={() => step(1)}
          >
            <ChevronRight />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!svgs}
            onClick={play}
          >
            <Play />
            播放
          </Button>
        </div>
      )}
    </div>
  )
}
