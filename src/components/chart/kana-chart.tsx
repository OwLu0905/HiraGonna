"use client"

import * as React from "react"

import { WritingSheet } from "@/components/chart/writing-sheet"
import { KanaGrid } from "@/components/kana-grid"
import { Button } from "@/components/ui/button"
import {
  FONT_LABELS,
  SCRIPT_LABELS,
  SCRIPT_SETS,
  SET_LABELS,
  type KanaFont,
  type KanaSet,
  toKatakana,
  type Kana,
  type Script,
} from "@/lib/hiragana"
import { DEFAULT_CHART_FONT, saveChartFont } from "@/lib/chart-font-cookie"
import { cn } from "@/lib/utils"

/** "both" pairs each hiragana with its katakana in a single cell. */
export type ChartScript = Script | "both"

export function KanaChart({
  script = "hiragana",
  initialFont = DEFAULT_CHART_FONT,
}: {
  script?: ChartScript
  /** Saved font, read from the cookie by the server page. */
  initialFont?: KanaFont
}) {
  const [font, setFontState] = React.useState<KanaFont>(initialFont)
  const setFont = (next: KanaFont) => {
    setFontState(next)
    saveChartFont(next)
  }
  const paired = script === "both"
  // Paired mode lays out the hiragana grid and derives each katakana from it,
  // so katakana-only sets (外来語音) have no pair and are left out.
  const gridScript: Script = paired ? "hiragana" : script
  const fontClass = font === "gothic" ? "font-gothic" : "font-kyokasho"
  // The sheet keeps showing the last kana while it animates closed.
  const [writing, setWriting] = React.useState<Kana | null>(null)
  const [writingOpen, setWritingOpen] = React.useState(false)

  const renderKana = (kana: Kana) => (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => {
        setWriting(kana)
        setWritingOpen(true)
      }}
      className="flex w-full cursor-pointer flex-col items-center gap-0.5 rounded-lg border bg-card px-1 py-2 transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {paired ? (
        <span
          lang="ja"
          className={cn(
            "flex items-baseline gap-1.5 leading-none",
            kana.set === "contracted" ? "text-xl" : "text-2xl",
            fontClass
          )}
        >
          <span>{kana.kana}</span>
          <span>{toKatakana(kana.kana)}</span>
        </span>
      ) : (
        <span lang="ja" className={cn("text-2xl leading-none", fontClass)}>
          {kana.kana}
        </span>
      )}
      <span className="text-2xs text-muted-foreground">{kana.romaji}</span>
    </button>
  )

  const visibleSets = (Object.keys(SET_LABELS) as KanaSet[]).filter(
    (set) => SCRIPT_SETS[gridScript][set].length > 0
  )
  // Order the writing sheet steps through: gojūon order, set by set.
  const sequence = visibleSets.flatMap((set) => SCRIPT_SETS[gridScript][set])

  const minColumnWidth = (set: KanaSet) =>
    !paired ? undefined : set === "contracted" ? "5.5rem" : "4.5rem"

  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-4xl flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-gothic text-2xl font-semibold">
              五十音表（
              {paired
                ? `${SCRIPT_LABELS.hiragana}・${SCRIPT_LABELS.katakana}`
                : SCRIPT_LABELS[script]}
              ）
            </h1>
            <p className="text-sm text-muted-foreground">
              橫軸是子音（行），縱軸是母音（段）。
              {paired && "每格左為平假名、右為片假名。"}
              點任一格可看筆順。
            </p>
          </div>
          <div role="group" aria-label="字體" className="flex items-center gap-1">
            {(Object.keys(FONT_LABELS) as KanaFont[]).map((key) => (
              <Button
                key={key}
                size="sm"
                variant={font === key ? "secondary" : "ghost"}
                className={cn(font !== key && "text-muted-foreground")}
                aria-pressed={font === key}
                onClick={() => setFont(key)}
              >
                {FONT_LABELS[key]}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-8">
          {visibleSets.map((set) => (
            <section key={set} className="flex flex-col gap-1.5">
              <h3 className="text-sm font-medium text-muted-foreground">
                {SET_LABELS[set]}
              </h3>
              <KanaGrid
                set={set}
                script={gridScript}
                minColumnWidth={minColumnWidth(set)}
                renderKana={renderKana}
              />
            </section>
          ))}
        </div>
      </div>
      <WritingSheet
        kana={writing}
        paired={paired}
        sequence={sequence}
        onSelect={setWriting}
        open={writingOpen}
        onOpenChange={setWritingOpen}
      />
    </div>
  )
}
