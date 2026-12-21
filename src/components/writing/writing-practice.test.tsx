import { readFileSync } from "node:fs"
import path from "node:path"

import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { BlankChart } from "@/components/writing/blank-chart"
import { KanaIndex } from "@/components/writing/kana-index"
import { WritingPractice } from "@/components/writing/writing-practice"

// Stand-in for the Next.js router: useSearchParams follows window.location,
// re-rendering on history changes the way Next.js syncs it with
// pushState / replaceState.
const router = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react")
  const subscribe = (onChange: () => void) => {
    window.addEventListener("test:history", onChange)
    return () => window.removeEventListener("test:history", onChange)
  }
  return {
    useSearchParams: () =>
      new URLSearchParams(
        useSyncExternalStore(subscribe, () => window.location.search),
      ),
    useRouter: () => router,
  }
})
vi.mock("next/link", () => ({
  default: ({ href, ...props }: { href: string }) => (
    <a href={href} {...props} />
  ),
}))

function setUrl(url: string) {
  act(() => {
    window.history.replaceState(null, "", url)
  })
}

beforeEach(() => {
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method].bind(window.history)
    vi.spyOn(window.history, method).mockImplementation((...args) => {
      original(...args)
      window.dispatchEvent(new Event("test:history"))
    })
  }
  setUrl("/kana/write")
  router.push.mockReset()
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      try {
        return new Response(
          readFileSync(path.join(process.cwd(), "public", url), "utf8"),
        )
      } catch {
        return new Response("", { status: 404 })
      }
    }),
  )
  // jsdom has no canvas backend.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const pad = (label: string) =>
  screen.getByRole("img", { name: new RegExp(`^${label}書寫區`) })

function stroke(canvas: HTMLElement, pointerType: string, pointerId = 1) {
  fireEvent.pointerDown(canvas, {
    pointerId,
    pointerType,
    clientX: 10,
    clientY: 10,
  })
  fireEvent.pointerMove(canvas, {
    pointerId,
    pointerType,
    clientX: 40,
    clientY: 40,
  })
  fireEvent.pointerUp(canvas, { pointerId, pointerType })
}

describe("WritingPractice", () => {
  test("pairs hiragana and katakana pads for the same kana", async () => {
    render(<WritingPractice />)
    expect(pad("平假名")).toHaveAccessibleName("平假名書寫區：寫 あ")
    expect(pad("片假名")).toHaveAccessibleName("片假名書寫區：寫 ア")
    expect(await screen.findByText("0 / 3 筆")).toBeInTheDocument() // あ
    expect(await screen.findByText("0 / 2 筆")).toBeInTheDocument() // ア

    await userEvent.click(screen.getByRole("button", { name: "下一個" }))
    expect(pad("平假名")).toHaveAccessibleName("平假名書寫區：寫 い")
    expect(pad("片假名")).toHaveAccessibleName("片假名書寫區：寫 イ")
  })

  test("counts strokes", async () => {
    render(<WritingPractice />)
    await screen.findByText("0 / 3 筆")
    stroke(pad("平假名"), "mouse")
    stroke(pad("平假名"), "mouse")
    expect(screen.getByText("2 / 3 筆")).toBeInTheDocument()

    stroke(pad("片假名"), "mouse")
    await userEvent.click(screen.getByRole("button", { name: "重寫" }))
    expect(await screen.findByText("0 / 3 筆")).toBeInTheDocument()
    expect(screen.getByText("0 / 2 筆")).toBeInTheDocument()
  })

  test("ignores touches once a pencil has been used (palm rejection)", async () => {
    render(<WritingPractice />)
    await screen.findByText("0 / 3 筆")
    stroke(pad("平假名"), "touch")
    expect(screen.getByText("1 / 3 筆")).toBeInTheDocument()
    stroke(pad("平假名"), "pen", 2)
    stroke(pad("平假名"), "touch", 3)
    expect(screen.getByText("2 / 3 筆")).toBeInTheDocument()
  })

  test("recall mode hides the model glyphs", async () => {
    const { container } = render(<WritingPractice />)
    await screen.findByText("0 / 3 筆")
    expect(container.querySelector(".writing-guide")).not.toBeNull()
    await userEvent.click(screen.getByRole("button", { name: "默寫" }))
    expect(container.querySelector(".writing-guide")).toBeNull()
  })
})

test("numbers the guide strokes", async () => {
  const { container } = render(<WritingPractice />)
  await screen.findByText("0 / 3 筆")
  const guide = container.querySelector(".writing-guide")!
  expect(
    Array.from(guide.querySelectorAll("[data-stroke-label]")).map(
      (l) => l.textContent,
    ),
  ).toEqual(["1", "2", "3"])
})

describe("query state", () => {
  test("the kana and mode come from the query", async () => {
    setUrl("/kana/write?kana=ぎゃ&mode=recall")
    const { container } = render(<WritingPractice />)
    expect(pad("平假名")).toHaveAccessibleName("平假名書寫區：寫 ぎゃ")
    expect(pad("片假名")).toHaveAccessibleName("片假名書寫區：寫 ギャ")
    expect(screen.getByRole("button", { name: "拗音" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(screen.getByRole("button", { name: "默寫" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(container.querySelector(".writing-guide")).toBeNull()
  })

  test("prev / next, sets and mode update the query", async () => {
    render(<WritingPractice />)
    await userEvent.click(screen.getByRole("button", { name: "下一個" }))
    expect(window.location.search).toBe(`?kana=${encodeURIComponent("い")}`)
    await userEvent.click(screen.getByRole("button", { name: "默寫" }))
    expect(new URLSearchParams(window.location.search).get("mode")).toBe(
      "recall",
    )
    await userEvent.click(screen.getByRole("button", { name: "濁音・半濁音" }))
    expect(new URLSearchParams(window.location.search).get("kana")).toBe("が")
    expect(pad("平假名")).toHaveAccessibleName("平假名書寫區：寫 が")
  })

  test("全部假名 links to the grid page, keeping kana and mode", () => {
    setUrl("/kana/write?kana=ほ&mode=recall")
    render(<WritingPractice />)
    const link = screen.getByRole("button", { name: /全部假名/ })
    const href = new URL(link.getAttribute("href")!, "http://x")
    expect(href.pathname).toBe("/kana/write/all")
    expect(href.searchParams.get("kana")).toBe("ほ")
    expect(href.searchParams.get("mode")).toBe("recall")
  })
})

describe("KanaIndex (/kana/write/all)", () => {
  test("marks the current pair and links back to it", () => {
    setUrl("/kana/write/all?kana=ほ")
    render(<KanaIndex />)
    expect(
      screen.getByRole("button", { name: "ほ・ホ（ho）" }),
    ).toHaveAttribute("aria-current", "true")
    expect(screen.getByRole("button", { name: /返回書寫/ })).toHaveAttribute(
      "href",
      `/kana/write?kana=${encodeURIComponent("ほ")}`,
    )
  })

  test("picking a pair navigates to it, keeping the mode", async () => {
    setUrl("/kana/write/all?mode=recall")
    render(<KanaIndex />)
    await userEvent.click(
      screen.getByRole("button", { name: "ぎゃ・ギャ（gya）" }),
    )
    await vi.waitFor(() => expect(router.push).toHaveBeenCalled())
    const href = new URL(router.push.mock.calls[0][0], "http://x")
    expect(href.pathname).toBe("/kana/write")
    expect(href.searchParams.get("kana")).toBe("ぎゃ")
    expect(href.searchParams.get("mode")).toBe("recall")
  })
})

describe("palm rejection", () => {
  // Each test starts well after any earlier pen use (module state).
  let now = 1e6
  beforeEach(() => {
    now += 1e6
    vi.spyOn(performance, "now").mockImplementation(() => now)
  })
  const down = (el: HTMLElement, pointerType: string, pointerId: number) =>
    fireEvent.pointerDown(el, {
      pointerId,
      pointerType,
      clientX: 5,
      clientY: 5,
    })

  test("drops a touch the system cancels", async () => {
    render(<WritingPractice />)
    await screen.findByText("0 / 3 筆")
    down(pad("平假名"), "touch", 1)
    fireEvent.pointerCancel(pad("平假名"), {
      pointerId: 1,
      pointerType: "touch",
    })
    expect(screen.getByText("0 / 3 筆")).toBeInTheDocument()
  })

  test("drops a palm resting on the other pad when the pencil starts", async () => {
    render(<WritingPractice />)
    await screen.findByText("0 / 2 筆")
    down(pad("片假名"), "touch", 1)
    stroke(pad("平假名"), "pen", 2)
    fireEvent.pointerUp(pad("片假名"), { pointerId: 1, pointerType: "touch" })
    expect(screen.getByText("1 / 3 筆")).toBeInTheDocument()
    expect(screen.getByText("0 / 2 筆")).toBeInTheDocument()
  })

  test("lets a finger draw again once the pencil has been idle", async () => {
    render(<WritingPractice />)
    await screen.findByText("0 / 3 筆")
    stroke(pad("平假名"), "pen", 1)
    now += 10_000
    stroke(pad("平假名"), "touch", 2)
    expect(screen.getByText("1 / 3 筆")).toBeInTheDocument()
    now += 30_000
    stroke(pad("平假名"), "touch", 3)
    expect(screen.getByText("2 / 3 筆")).toBeInTheDocument()
  })
})

test("says so when the model glyph can't load, and 重寫 retries", async () => {
  // ゆ isn't used by any other test, so it isn't cached.
  setUrl("/kana/write?kana=ゆ")
  const working = globalThis.fetch
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("", { status: 500 })),
  )
  render(<WritingPractice />)
  expect(await screen.findAllByText(/範本載入失敗/)).toHaveLength(2)
  vi.stubGlobal("fetch", working)
  await userEvent.click(screen.getByRole("button", { name: "重寫" }))
  expect(await screen.findAllByText("0 / 2 筆")).toHaveLength(2)
  expect(screen.queryByText(/範本載入失敗/)).toBeNull()
})

test("an unknown kana or mode in the query falls back to the defaults", () => {
  setUrl("/kana/write?kana=xyz&mode=nope")
  render(<WritingPractice />)
  expect(pad("平假名")).toHaveAccessibleName("平假名書寫區：寫 あ")
  expect(screen.getByRole("button", { name: "描字" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
})

describe("BlankChart (/kana/blank)", () => {
  test("every cell has its own name", () => {
    render(<BlankChart />)
    const names = screen
      .getAllByRole("img")
      .map((c) => c.getAttribute("aria-label"))
    expect(new Set(names).size).toBe(names.length)
  })

  test("the eraser toggles, and 全部重寫 goes back to writing", async () => {
    render(<BlankChart />)
    const eraser = screen.getByRole("button", { name: "橡皮擦" })
    await userEvent.click(eraser)
    expect(eraser).toHaveAttribute("aria-pressed", "true")
    await userEvent.click(screen.getByRole("button", { name: "全部重寫" }))
    expect(eraser).toHaveAttribute("aria-pressed", "false")
  })

  test("has an empty cell for every kana, without showing any of them", () => {
    const { container } = render(<BlankChart />)
    // 46 清音 + 25 濁音・半濁音 + 33 拗音, for each script.
    expect(container.querySelectorAll("canvas")).toHaveLength(
      2 * (46 + 25 + 33),
    )
    const tables = screen.getAllByRole("table").map((t) => t.textContent)
    expect(tables.join("")).not.toMatch(/[ぁ-んァ-ン]/)
  })

  test("全部重寫 replaces every cell with a fresh one", async () => {
    render(<BlankChart />)
    const cell = () =>
      screen.getByRole("img", { name: "平假名 a（a 行）書寫格" })
    const before = cell()
    await userEvent.click(screen.getByRole("button", { name: "全部重寫" }))
    expect(cell()).not.toBe(before)
  })
})
