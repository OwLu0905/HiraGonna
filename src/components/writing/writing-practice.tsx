"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight, LayoutGrid, RotateCcw } from "lucide-react"

import {
  ALL_KANA_PATH,
  MODE_LABELS,
  PAIRED_SETS,
  parsePracticeQuery,
  practiceHref,
  WRITE_PATH,
  type Mode,
  type PracticeQuery,
} from "@/components/writing/practice-query"
import { WritingPad } from "@/components/writing/writing-pad"
import { Button } from "@/components/ui/button"
import {
  KANA_SETS,
  SCRIPT_LABELS,
  SET_LABELS,
  toKatakana,
  type Kana,
} from "@/lib/hiragana"
import { cn } from "@/lib/utils"

/**
 * /kana/write: each kana's hiragana and katakana side by side on canvases
 * you write on with a pencil, finger or mouse. The kana and mode start from
 * the query the page was opened with (see practice-query.ts), read on the
 * server so the page is in the HTML rather than waiting on a client-side
 * Suspense boundary.
 */
export function WritingPractice({ query }: { query: PracticeQuery }) {
  const [{ kana, mode }, setPractice] = React.useState(() =>
    parsePracticeQuery(query),
  )
  // Bumped by 重寫 to remount (clear) both pads — an action, not page state.
  const [round, setRound] = React.useState(0)

  const sequence = KANA_SETS[kana.set]
  const index = sequence.findIndex((k) => k.kana === kana.kana)
  const hira = kana.kana
  const kata = toKatakana(hira)

  /**
   * Switch kana or mode in place, mirroring it into the URL with replaceState:
   * no server round trip, no pile of history entries, and a refresh or
   * bookmark still restores it.
   */
  const show = (nextKana: Kana, nextMode: Mode) => {
    setPractice({ kana: nextKana, mode: nextMode })
    window.history.replaceState(
      null,
      "",
      practiceHref(WRITE_PATH, nextKana, nextMode),
    )
  }

  const go = (next: number) =>
    show(sequence[(next + sequence.length) % sequence.length], mode)

  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-4xl flex-col gap-4 md:gap-6">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="flex flex-col gap-1">
            <h1 className="font-gothic text-2xl font-semibold">書寫練習</h1>
            <p className="hidden text-sm text-muted-foreground sm:block">
              平假名與片假名一組，用 Apple Pencil、手指或滑鼠在格子裡寫。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={practiceHref(ALL_KANA_PATH, kana, mode)} />}
            >
              <LayoutGrid />
              全部假名
            </Button>
            <div
              role="group"
              aria-label="假名組"
              className="flex items-center gap-1"
            >
              {PAIRED_SETS.map((set) => (
                <Button
                  key={set}
                  size="sm"
                  variant={kana.set === set ? "secondary" : "ghost"}
                  className={cn(kana.set !== set && "text-muted-foreground")}
                  aria-pressed={kana.set === set}
                  onClick={() => show(KANA_SETS[set][0], mode)}
                >
                  {SET_LABELS[set]}
                </Button>
              ))}
            </div>
            <div
              role="group"
              aria-label="模式"
              className="flex items-center gap-1"
            >
              {(Object.keys(MODE_LABELS) as Mode[]).map((key) => (
                <Button
                  key={key}
                  size="sm"
                  variant={mode === key ? "secondary" : "ghost"}
                  className={cn(mode !== key && "text-muted-foreground")}
                  aria-pressed={mode === key}
                  onClick={() => show(kana, key)}
                >
                  {MODE_LABELS[key]}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Stacked on phones, sized so both pads fit the screen; side by side from sm. */}
        <div className="grid grid-cols-1 justify-items-center gap-4 sm:grid-cols-2 sm:gap-6">
          {[
            { label: SCRIPT_LABELS.hiragana, text: hira },
            { label: SCRIPT_LABELS.katakana, text: kata },
          ].map((pad) => (
            <WritingPad
              // A new kana starts on a blank pad.
              key={`${pad.label}-${pad.text}-${round}`}
              label={pad.label}
              text={pad.text}
              showGuide={mode === "trace"}
              className="max-w-[max(12rem,calc((100dvh-21rem)/2))] sm:max-w-[min(30rem,calc(100dvh-17rem))]"
            />
          ))}
        </div>

        <nav
          aria-label="切換假名"
          className="flex items-center justify-center gap-3"
        >
          <Button variant="outline" onClick={() => go(index - 1)}>
            <ChevronLeft />
            上一個
          </Button>
          <span className="min-w-20 text-center text-sm text-muted-foreground">
            <span className="text-foreground">{kana.romaji}</span>
            <span className="ml-2 text-xs tabular-nums">
              {index + 1} / {sequence.length}
            </span>
          </span>
          <Button variant="outline" onClick={() => go(index + 1)}>
            下一個
            <ChevronRight />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="重寫"
            onClick={() => setRound((r) => r + 1)}
          >
            <RotateCcw />
          </Button>
        </nav>
      </div>
    </div>
  )
}
