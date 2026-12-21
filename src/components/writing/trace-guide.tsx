"use client"

import * as React from "react"

import {
  loadStrokeSvg,
  STROKES_SELECTOR,
  strokeStart,
  type StrokeSvg,
} from "@/lib/stroke-svg"
import { cn } from "@/lib/utils"

interface StrokeLabel {
  n: number
  x: number
  y: number
}

// In 1024 viewBox units.
const LABEL_RADIUS = 42
/** Distances from where the ink starts to try, nearest first. */
const LABEL_GAPS = [92, 130, 170]
/** Closest two numbers may be, centre to centre, without touching. */
const LABEL_SPACING = 74
/** Directions to try, in degrees off straight behind the stroke. */
const LABEL_TURNS = Array.from({ length: 24 }, (_, i) =>
  i % 2 ? ((i + 1) / 2) * 15 : (-i / 2) * 15,
)

/**
 * Where to put each stroke's number: just before the point where its ink
 * begins, turned or moved out as needed so it sits neither on the glyph nor
 * on a number already placed.
 * Needs the SVG in the document (geometry APIs); falls back to the start of
 * the stroke's centre line where those APIs are missing.
 */
function placeLabels(svg: SVGSVGElement, first: number): StrokeLabel[] {
  const strokes = Array.from(
    svg.querySelector(STROKES_SELECTOR)?.children ?? [],
  )
  const shadows = Array.from(
    svg.querySelectorAll<SVGGeometryElement>('[data-strokesvg="shadows"] path'),
  )
  const inFill = (el: SVGGeometryElement, x: number, y: number) => {
    try {
      return el.isPointInFill(new DOMPoint(x, y))
    } catch {
      return false
    }
  }
  const clear = (x: number, y: number) =>
    x > LABEL_RADIUS &&
    x < 1024 - LABEL_RADIUS &&
    y > LABEL_RADIUS &&
    y < 1024 - LABEL_RADIUS &&
    [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [0.7, 0.7],
      [-0.7, 0.7],
      [0.7, -0.7],
      [-0.7, -0.7],
    ].every(
      ([dx, dy]) =>
        !shadows.some((s) =>
          inFill(s, x + dx * LABEL_RADIUS, y + dy * LABEL_RADIUS),
        ),
    )

  const placed: StrokeLabel[] = []
  const free = (x: number, y: number) =>
    placed.every((l) => Math.hypot(l.x - x, l.y - y) >= LABEL_SPACING)

  const place = (stroke: Element, n: number): StrokeLabel => {
    const path = (
      stroke.matches("path") ? stroke : stroke.querySelector("path")
    ) as SVGGeometryElement | null
    const fallback = () => {
      const [x, y] = strokeStart(stroke) ?? [512, 512]
      return { n, x, y }
    }
    if (!path || typeof path.getPointAtLength !== "function") return fallback()

    // The stroke's own ink: the shadow path its clip-path points at.
    const clipId = path.getAttribute("clip-path")?.match(/#([^)]+)/)?.[1]
    const href = svg.querySelector(`[id="${clipId}"] use`)?.getAttribute("href")
    const ink = href
      ? svg.querySelector<SVGGeometryElement>(`[id="${href.slice(1)}"]`)
      : null
    let total: number
    try {
      total = path.getTotalLength()
    } catch {
      return fallback()
    }
    if (!total) return fallback()

    let at = 0
    if (ink) {
      while (at < total) {
        const p = path.getPointAtLength(at)
        if (inFill(ink, p.x, p.y)) break
        at += 6
      }
      if (at >= total) at = 0
    }
    const start = path.getPointAtLength(at)
    const ahead = path.getPointAtLength(Math.min(at + 24, total))
    const len = Math.hypot(ahead.x - start.x, ahead.y - start.y) || 1
    // Point back against the writing direction, then try turning either way.
    const bx = -(ahead.x - start.x) / len
    const by = -(ahead.y - start.y) / len
    const candidates = LABEL_GAPS.flatMap((gap) =>
      LABEL_TURNS.map((deg) => {
        const r = (deg * Math.PI) / 180
        return {
          n,
          x: start.x + (bx * Math.cos(r) - by * Math.sin(r)) * gap,
          y: start.y + (bx * Math.sin(r) + by * Math.cos(r)) * gap,
        }
      }),
    ).filter(({ x, y }) => clear(x, y))
    const clamp = (v: number) =>
      Math.min(Math.max(v, LABEL_RADIUS), 1024 - LABEL_RADIUS)
    const crowding = (l: StrokeLabel) =>
      Math.min(...placed.map((o) => Math.hypot(o.x - l.x, o.y - l.y)))
    return (
      candidates.find(({ x, y }) => free(x, y)) ??
      // No free spot: the one farthest from the other numbers.
      candidates.sort((a, b) => crowding(b) - crowding(a))[0] ?? {
        n,
        x: clamp(start.x + bx * LABEL_GAPS[0]),
        y: clamp(start.y + by * LABEL_GAPS[0]),
      }
    )
  }

  strokes.forEach((stroke, i) => placed.push(place(stroke, first + i + 1)))
  return placed
}

/** One model glyph with its stroke numbers drawn on a layer above it. */
function GuideGlyph({
  svg,
  first,
  className,
}: {
  svg: StrokeSvg
  /** Strokes in earlier glyphs (きゃ numbers on from き). */
  first: number
  className?: string
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [labels, setLabels] = React.useState<StrokeLabel[]>([])
  React.useLayoutEffect(() => {
    const el = ref.current?.querySelector("svg")
    if (el) setLabels(placeLabels(el, first))
  }, [svg, first])
  return (
    <div className={cn("relative", className)}>
      <div
        ref={ref}
        className="size-full"
        dangerouslySetInnerHTML={{ __html: svg.markup }}
      />
      <svg viewBox="0 0 1024 1024" className="absolute inset-0 size-full">
        {labels.map((l) => (
          <text key={l.n} data-stroke-label="" x={l.x} y={l.y}>
            {l.n}
          </text>
        ))}
      </svg>
    </div>
  )
}

/** Guides loaded so far, so a kana seen before shows without a flash. */
const guides = new Map<string, StrokeSvg[]>()

/**
 * The model glyph(s) for `text`: null while loading, or for good if `failed`
 * (remount to retry).
 */
export function useGuide(text: string) {
  const [svgs, setSvgs] = React.useState(() => guides.get(text) ?? null)
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => {
    if (guides.has(text)) return
    let cancelled = false
    Promise.all(Array.from(text).map(loadStrokeSvg)).then(
      (loaded) => {
        guides.set(text, loaded)
        if (!cancelled) setSvgs(loaded)
      },
      () => !cancelled && setFailed(true),
    )
    return () => {
      cancelled = true
    }
  }, [text])
  return { svgs, failed }
}

/** Faint model glyph(s) to trace over, with each stroke's number. */
export function TraceGuide({ svgs }: { svgs: StrokeSvg[] }) {
  return (
    <div
      aria-hidden="true"
      className="writing-guide absolute inset-0 flex items-center justify-center"
    >
      <div
        className={svgs.length > 1 ? "flex aspect-[2/1] w-full" : "size-full"}
      >
        {svgs.map((svg, i) => (
          <GuideGlyph
            key={i}
            svg={svg}
            first={svgs.slice(0, i).reduce((sum, s) => sum + s.strokeCount, 0)}
            className={svgs.length > 1 ? "aspect-square w-1/2" : "size-full"}
          />
        ))}
      </div>
    </div>
  )
}
