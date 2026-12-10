import { FONT_LABELS, type KanaFont } from "@/lib/hiragana"

/**
 * The chart font preference lives in a cookie (not localStorage) so the server
 * can render the saved font directly — no flash of the default on refresh.
 */
export const CHART_FONT_COOKIE = "hiragonna-chart-font"
export const DEFAULT_CHART_FONT: KanaFont = "kyokasho"

const ONE_YEAR_S = 60 * 60 * 24 * 365

export function parseChartFont(value: string | undefined): KanaFont {
  return value !== undefined && Object.hasOwn(FONT_LABELS, value)
    ? (value as KanaFont)
    : DEFAULT_CHART_FONT
}

/** Browser-only: remember the font for future requests to any chart page. */
export function saveChartFont(font: KanaFont): void {
  document.cookie = `${CHART_FONT_COOKIE}=${font}; path=/; max-age=${ONE_YEAR_S}; samesite=lax`
}
