"use client"

import * as React from "react"

/** A point in pad coordinates (0–1 on both axes) with pen pressure 0–1. */
interface Point {
  x: number
  y: number
  p: number
}

interface Stroke {
  points: Point[]
  /** Drawn with a stylus: width follows pressure. */
  pen: boolean
  /** Rubs out the ink under it instead of adding ink. */
  erase: boolean
}

/** Eraser width as a share of the pad's side. */
const ERASER_WIDTH = 0.2

/** Line width as a share of the pad's side (finger / mouse, or pen at mid pressure). */
const BASE_WIDTH = 0.04

function widthAt(stroke: Stroke, p: number, side: number) {
  if (stroke.erase) return ERASER_WIDTH * side
  const base = BASE_WIDTH * side
  return stroke.pen ? base * (0.45 + p * 1.1) : base
}

/**
 * Draw one stroke as quadratic curves through the midpoints of its samples,
 * which smooths the jitter of raw pointer input.
 */
function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  side: number,
) {
  const pts = stroke.points.map((pt) => ({
    x: pt.x * side,
    y: pt.y * side,
    p: pt.p,
  }))
  if (pts.length === 0) return
  if (pts.length === 1) {
    ctx.beginPath()
    ctx.arc(
      pts[0].x,
      pts[0].y,
      widthAt(stroke, pts[0].p, side) / 2,
      0,
      Math.PI * 2,
    )
    ctx.fill()
    return
  }
  const mid = (a: Point, b: Point) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  })
  let from = { x: pts[0].x, y: pts[0].y }
  for (let i = 1; i < pts.length; i++) {
    const to = i === pts.length - 1 ? pts[i] : mid(pts[i], pts[i + 1])
    ctx.beginPath()
    ctx.lineWidth = widthAt(stroke, pts[i].p, side)
    ctx.moveTo(from.x, from.y)
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, to.x, to.y)
    ctx.stroke()
    from = to
  }
}

/**
 * Palm rejection: touches are ignored while the stylus is in use, meaning for
 * this long after it last touched any canvas. After that a finger draws again.
 * Shared by all canvases because a palm usually rests on a different cell of
 * the blank chart than the one being written in.
 */
const PEN_IDLE_MS = 30_000
let lastPenAt = -Infinity
const penInUse = () => performance.now() - lastPenAt < PEN_IDLE_MS

/**
 * A square, transparent handwriting surface that fills its (relatively
 * positioned) parent. Works with Apple Pencil (pressure sensitive), a finger
 * or a mouse. Remount it (change its key) to clear it.
 */
export function InkCanvas({
  label,
  erasing = false,
  onStrokeCount,
}: {
  label: string
  /** Rub out instead of writing. */
  erasing?: boolean
  /** Called with the number of written strokes (erasing doesn't count). */
  onStrokeCount?: (count: number) => void
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const strokesRef = React.useRef<Stroke[]>([])
  const activeRef = React.useRef<{
    id: number
    type: string
    stroke: Stroke
  } | null>(null)
  const rectRef = React.useRef<DOMRect | null>(null)
  const frameRef = React.useRef(0)

  const redraw = React.useCallback(() => {
    frameRef.current = 0
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const dpr = window.devicePixelRatio || 1
    const side = canvas.width / dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, side, side)
    const color = getComputedStyle(canvas).color
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    const all = activeRef.current
      ? [...strokesRef.current, activeRef.current.stroke]
      : strokesRef.current
    for (const stroke of all) {
      ctx.globalCompositeOperation = stroke.erase
        ? "destination-out"
        : "source-over"
      drawStroke(ctx, stroke, side)
    }
    ctx.globalCompositeOperation = "source-over"
  }, [])

  const scheduleRedraw = React.useCallback(() => {
    if (!frameRef.current) frameRef.current = requestAnimationFrame(redraw)
  }, [redraw])

  // Keep the backing store at device resolution as the pad resizes.
  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      const dpr = window.devicePixelRatio || 1
      const side = Math.round(entry.contentRect.width * dpr)
      if (canvas.width !== side) {
        canvas.width = side
        canvas.height = side
      }
      redraw()
    })
    observer.observe(canvas)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frameRef.current)
    }
  }, [redraw])

  const toPoint = (
    e: { clientX: number; clientY: number; pressure: number },
    pen: boolean,
  ): Point => {
    const rect = rectRef.current!
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      p: pen ? e.pressure || 0.5 : 0.5,
    }
  }

  const commit = (stroke: Stroke) => {
    strokesRef.current = [...strokesRef.current, stroke]
    onStrokeCount?.(strokesRef.current.filter((s) => !s.erase).length)
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return
    const pen = e.pointerType === "pen"
    if (pen) {
      lastPenAt = performance.now()
      // A palm that touched down first loses to the pencil.
      if (activeRef.current?.type === "touch") activeRef.current = null
    } else if (e.pointerType === "touch" && penInUse()) {
      return
    }
    if (activeRef.current) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    rectRef.current = e.currentTarget.getBoundingClientRect()
    activeRef.current = {
      id: e.pointerId,
      type: e.pointerType,
      stroke: { pen, erase: erasing, points: [toPoint(e, pen)] },
    }
    scheduleRedraw()
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const active = activeRef.current
    if (!active || active.id !== e.pointerId) return
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? []
    const events = samples.length > 0 ? samples : [e.nativeEvent]
    const { points, pen } = active.stroke
    for (const sample of events) {
      const pt = toPoint(sample, pen)
      // Ease pressure so the line width doesn't flicker.
      const prev = points[points.length - 1]
      if (prev) pt.p = prev.p * 0.6 + pt.p * 0.4
      points.push(pt)
    }
    scheduleRedraw()
  }

  const onPointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const active = activeRef.current
    if (!active || active.id !== e.pointerId) return
    activeRef.current = null
    if (active.type === "pen") lastPenAt = performance.now()
    // Drop a palm: a touch the system cancelled, or one still resting when the
    // pencil started (perhaps on another canvas).
    const palm =
      active.type === "touch" && (e.type === "pointercancel" || penInUse())
    if (!palm) commit(active.stroke)
    scheduleRedraw()
  }

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className="absolute inset-0 size-full cursor-crosshair touch-none text-foreground select-none [-webkit-touch-callout:none] [-webkit-user-select:none]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onContextMenu={(e) => e.preventDefault()}
    />
  )
}
