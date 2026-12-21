import { readFileSync } from "node:fs"
import path from "node:path"

import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { KanaChart } from "@/components/chart/kana-chart"
import { StrokePlayer } from "@/components/chart/stroke-player"
import { SCRIPT_SETS } from "@/lib/hiragana"
import { strokeSvgUrl } from "@/lib/stroke-svg"

// Serve the real files from public/ so tests cover the shipped SVGs.
function serveStrokeSvgs() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      try {
        const body = readFileSync(path.join(process.cwd(), "public", url), "utf8")
        return new Response(body, { status: 200 })
      } catch {
        return new Response("", { status: 404 })
      }
    })
  )
}

const strokes = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll('[data-strokesvg="strokes"]')
  ).flatMap((g) => Array.from(g.children))

describe("StrokePlayer", () => {
  beforeEach(serveStrokeSvgs)
  afterEach(() => vi.unstubAllGlobals())

  test("every glyph in every kana set has a stroke SVG", () => {
    const glyphs = new Set(
      Object.values(SCRIPT_SETS).flatMap((sets) =>
        Object.values(sets).flatMap((set) =>
          set.flatMap((kana) => Array.from(kana.kana))
        )
      )
    )
    const missing = [...glyphs].filter((glyph) => {
      try {
        readFileSync(path.join(process.cwd(), "public", strokeSvgUrl(glyph)))
        return false
      } catch {
        return true
      }
    })
    expect(missing).toEqual([])
  })

  test("opens still and only animates on 播放", async () => {
    const user = userEvent.setup()
    const { container } = render(<StrokePlayer text="あ" />)

    expect(await screen.findByText("0 / 3 筆")).toBeInTheDocument()
    expect(strokes(container).map((el) => el.getAttribute("data-stroke-state")))
      .toEqual([null, null, null])

    await user.click(screen.getByRole("button", { name: "播放" }))
    expect(strokes(container).map((el) => el.getAttribute("data-stroke-state")))
      .toEqual(["play", "play", "play"])
  })

  test("steps one stroke at a time", async () => {
    const user = userEvent.setup()
    const { container } = render(<StrokePlayer text="あ" />)
    await screen.findByText("0 / 3 筆")

    await user.click(screen.getByRole("button", { name: "下一筆" }))
    expect(screen.getByText("1 / 3 筆")).toBeInTheDocument()
    expect(strokes(container).map((el) => el.getAttribute("data-stroke-state")))
      .toEqual(["draw", null, null])

    await user.click(screen.getByRole("button", { name: "下一筆" }))
    expect(strokes(container).map((el) => el.getAttribute("data-stroke-state")))
      .toEqual(["done", "draw", null])

    await user.click(screen.getByRole("button", { name: "上一筆" }))
    expect(screen.getByText("1 / 3 筆")).toBeInTheDocument()
    expect(strokes(container).map((el) => el.getAttribute("data-stroke-state")))
      .toEqual(["done", null, null])
  })

  test("numbers each stroke and marks the current one", async () => {
    const user = userEvent.setup()
    const { container } = render(<StrokePlayer text="あ" />)
    await screen.findByText("0 / 3 筆")

    const labels = () =>
      Array.from(container.querySelectorAll("[data-stroke-label]"))
    expect(labels().map((l) => l.textContent)).toEqual(["1", "2", "3"])
    // Labels sit where the stroke starts (あ's first stroke: m114 328).
    expect(labels()[0]).toHaveAttribute("x", "114")
    expect(labels()[0]).toHaveAttribute("y", "328")

    const current = () =>
      strokes(container).map((el) => el.hasAttribute("data-stroke-current"))
    expect(current()).toEqual([false, false, false])

    await user.click(screen.getByRole("button", { name: "下一筆" }))
    await user.click(screen.getByRole("button", { name: "下一筆" }))
    expect(current()).toEqual([false, true, false])
    expect(labels().map((l) => l.hasAttribute("data-stroke-current")))
      .toEqual([false, true, false])
    // Re-renders reuse the labels instead of adding more.
    expect(labels()).toHaveLength(3)
  })

  test("contracted kana count and number strokes across both glyphs", async () => {
    const { container } = render(<StrokePlayer text="きゃ" />)
    // き 4 strokes + small ゃ 3 strokes
    expect(await screen.findByText("0 / 7 筆")).toBeInTheDocument()
    expect(
      Array.from(container.querySelectorAll("[data-stroke-label]")).map(
        (l) => l.textContent
      )
    ).toEqual(["1", "2", "3", "4", "5", "6", "7"])
  })

  test("shows a message when stroke data is missing", async () => {
    render(<StrokePlayer text="Ω" />)
    expect(await screen.findByText("筆順資料載入失敗")).toBeInTheDocument()
  })
})

describe("KanaChart writing sheet", () => {
  beforeEach(serveStrokeSvgs)
  afterEach(() => vi.unstubAllGlobals())

  test("tapping a paired cell shows how to write both scripts", async () => {
    const user = userEvent.setup()
    render(<KanaChart script="both" />)

    await user.click(screen.getByText("し").closest("button")!)

    const sheet = await screen.findByRole("dialog")
    expect(within(sheet).getByText("平假名")).toBeInTheDocument()
    expect(within(sheet).getByText("片假名")).toBeInTheDocument()
    expect(within(sheet).getByRole("img", { name: "し 的筆順" })).toBeInTheDocument()
    expect(within(sheet).getByRole("img", { name: "シ 的筆順" })).toBeInTheDocument()
    expect(await within(sheet).findByText("0 / 1 筆")).toBeInTheDocument()
    expect(await within(sheet).findByText("0 / 3 筆")).toBeInTheDocument()
  })

  test("single-script chart shows just that script", async () => {
    const user = userEvent.setup()
    render(<KanaChart script="katakana" />)

    await user.click(screen.getByText("ア").closest("button")!)

    const sheet = await screen.findByRole("dialog")
    expect(within(sheet).getByRole("img", { name: "ア 的筆順" })).toBeInTheDocument()
    expect(within(sheet).queryByText("平假名")).not.toBeInTheDocument()
  })

  test("previous / next buttons step through the chart in gojūon order", async () => {
    const user = userEvent.setup()
    render(<KanaChart script="both" />)

    await user.click(screen.getByText("あ").closest("button")!)
    const sheet = await screen.findByRole("dialog")
    expect(within(sheet).getByRole("button", { name: "上一個字" })).toBeDisabled()

    await user.click(within(sheet).getByRole("button", { name: "下一個字：い・イ" }))
    expect(within(sheet).getByRole("img", { name: "い 的筆順" })).toBeInTheDocument()
    expect(within(sheet).getByRole("img", { name: "イ 的筆順" })).toBeInTheDocument()
    expect(within(sheet).getByText("2 / 104")).toBeInTheDocument()

    await user.click(within(sheet).getByRole("button", { name: "上一個字：あ・ア" }))
    expect(within(sheet).getByRole("img", { name: "あ 的筆順" })).toBeInTheDocument()
  })

  test("the last kana of a set continues into the next set", async () => {
    const user = userEvent.setup()
    render(<KanaChart />)

    await user.click(screen.getAllByText("ん").at(-1)!.closest("button")!)
    const sheet = await screen.findByRole("dialog")
    await user.click(within(sheet).getByRole("button", { name: "下一個字：が" }))
    expect(within(sheet).getByRole("img", { name: "が 的筆順" })).toBeInTheDocument()
  })
})
