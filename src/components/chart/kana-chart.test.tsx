import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, test } from "vitest"

import { KanaChart } from "@/components/chart/kana-chart"
import { ALL_KANA, KATAKANA_SETS } from "@/lib/hiragana"
import { CHART_FONT_COOKIE, parseChartFont } from "@/lib/chart-font-cookie"

describe("KanaChart", () => {
  beforeEach(() => {
    document.cookie = `${CHART_FONT_COOKIE}=; path=/; max-age=0`
  })

  test("renders every kana (basic, voiced, contracted) with romaji", () => {
    render(<KanaChart />)
    for (const { kana } of ALL_KANA) {
      // getAllByText: ん also appears as its column header.
      expect(screen.getAllByText(kana).length).toBeGreaterThan(0)
    }
    expect(screen.getByText("shi")).toBeInTheDocument()
    expect(screen.getByRole("table", { name: "五十音表 清音" })).toBeInTheDocument()
    expect(
      screen.getByRole("table", { name: "五十音表 濁音・半濁音" })
    ).toBeInTheDocument()
    expect(screen.getByRole("table", { name: "五十音表 拗音" })).toBeInTheDocument()
  })

  test("katakana script renders katakana glyphs with the same romaji", () => {
    render(<KanaChart script="katakana" />)
    expect(
      screen.getByRole("heading", { name: "五十音表（片假名）" })
    ).toBeInTheDocument()
    for (const { kana } of KATAKANA_SETS.basic) {
      // getAllByText: ン also appears as its column header.
      expect(screen.getAllByText(kana).length).toBeGreaterThan(0)
    }
    expect(screen.getByText("キャ")).toBeInTheDocument()
    expect(screen.queryByText("あ")).not.toBeInTheDocument()
  })

  test("extended sounds appear only in the katakana chart", () => {
    const { unmount } = render(<KanaChart script="katakana" />)
    expect(screen.getByText("外来語音")).toBeInTheDocument()
    for (const { kana } of KATAKANA_SETS.extended) {
      expect(screen.getByText(kana)).toBeInTheDocument()
    }
    unmount()

    render(<KanaChart />)
    expect(screen.queryByText("外来語音")).not.toBeInTheDocument()
    expect(screen.queryByText("ヴ")).not.toBeInTheDocument()
  })

  test("paired chart shows each hiragana next to its katakana", () => {
    render(<KanaChart script="both" />)
    expect(
      screen.getByRole("heading", { name: "五十音表（平假名・片假名）" })
    ).toBeInTheDocument()
    for (const { kana } of [...ALL_KANA, ...KATAKANA_SETS.basic]) {
      expect(screen.getAllByText(kana).length).toBeGreaterThan(0)
    }
    const shi = screen.getByText("し").parentElement!
    expect(shi).toHaveTextContent("しシ")
    expect(screen.getByText("キャ").parentElement).toHaveTextContent("きゃキャ")
    // No hiragana pair exists for 外来語音, so it stays katakana-only.
    expect(screen.queryByText("外来語音")).not.toBeInTheDocument()
  })

  test("toggles between Kyōkasho and Gothic fonts and marks the current one", async () => {
    const user = userEvent.setup()
    render(<KanaChart />)

    expect(screen.getByRole("button", { name: "教科書体" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(screen.getByText("あ")).toHaveClass("font-kyokasho")

    await user.click(screen.getByRole("button", { name: "ゴシック体" }))

    expect(screen.getByText("あ")).toHaveClass("font-gothic")
    expect(screen.getByRole("button", { name: "ゴシック体" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(screen.getByRole("button", { name: "教科書体" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
  })

  test("saves the chosen font to a cookie", async () => {
    const user = userEvent.setup()
    render(<KanaChart />)
    await user.click(screen.getByRole("button", { name: "ゴシック体" }))
    expect(document.cookie).toContain(`${CHART_FONT_COOKIE}=gothic`)
  })

  test("renders the saved font from the first render", () => {
    render(<KanaChart script="katakana" initialFont="gothic" />)
    expect(screen.getByText("ア")).toHaveClass("font-gothic")
    expect(screen.getByRole("button", { name: "ゴシック体" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
  })

  test("parseChartFont falls back to the default for missing or bad values", () => {
    expect(parseChartFont("gothic")).toBe("gothic")
    expect(parseChartFont(undefined)).toBe("kyokasho")
    expect(parseChartFont("comic-sans")).toBe("kyokasho")
  })
})
