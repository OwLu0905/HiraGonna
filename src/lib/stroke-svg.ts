/** Stroke-order SVG for one glyph: public/strokes/<code point hex>.svg */
export function strokeSvgUrl(glyph: string): string {
  return `/strokes/${glyph.codePointAt(0)!.toString(16)}.svg`
}

export interface StrokeSvg {
  markup: string
  strokeCount: number
}

export const STROKES_SELECTOR = '[data-strokesvg="strokes"]'
const svgCache = new Map<string, Promise<StrokeSvg>>()

export function loadStrokeSvg(glyph: string): Promise<StrokeSvg> {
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

/** Where a stroke begins: the first point of its (first) path. */
export function strokeStart(stroke: Element): [number, number] | null {
  const path = stroke.matches("path") ? stroke : stroke.querySelector("path")
  const match = path
    ?.getAttribute("d")
    ?.match(/^\s*[Mm]\s*(-?\d*\.?\d+)[\s,]*(-?\d*\.?\d+)/)
  return match ? [Number(match[1]), Number(match[2])] : null
}
