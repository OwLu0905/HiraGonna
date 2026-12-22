"use client"

import * as React from "react"
import { Eraser, RotateCcw } from "lucide-react"

import { KanaGrid } from "@/components/kana-grid"
import { Button } from "@/components/ui/button"
import { InkCanvas } from "@/components/writing/ink-canvas"
import { PAIRED_SETS } from "@/components/writing/practice-query"
import { SCRIPT_LABELS, SET_LABELS, type Script } from "@/lib/hiragana"
import { cn } from "@/lib/utils"

/** /kana/blank: the kana charts with every cell empty, to fill in by hand. */
export function BlankChart() {
  // Bumped by 全部重寫 to remount (clear) every cell.
  const [round, setRound] = React.useState(0)
  const [erasing, setErasing] = React.useState(false)

  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-6xl flex-col gap-8">
        {/* Stays in reach while scrolling through the tables. The negative top
            cancels the layout's padding, so nothing shows above the bar. */}
        <div className="sticky -top-4 z-10 flex items-center justify-between gap-4 bg-background py-2 md:-top-8">
          <h1 className="font-gothic text-2xl font-semibold">空白五十音表</h1>
          <div className="flex items-center gap-1">
            <Button
              variant={erasing ? "secondary" : "ghost"}
              aria-pressed={erasing}
              onClick={() => setErasing((on) => !on)}
            >
              <Eraser />
              橡皮擦
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="全部重寫"
              onClick={() => {
                setRound((r) => r + 1)
                setErasing(false)
              }}
            >
              <RotateCcw />
            </Button>
          </div>
        </div>
        {(Object.keys(SCRIPT_LABELS) as Script[]).map((script) => (
          <section key={script} className="flex flex-col gap-6">
            <h2 className="font-gothic text-lg font-semibold">
              {SCRIPT_LABELS[script]}
            </h2>
            {PAIRED_SETS.map((set) => (
              <section key={set} className="flex flex-col gap-1.5">
                <h3 className="text-sm font-medium text-muted-foreground">
                  {SET_LABELS[set]}
                </h3>
                <KanaGrid
                  set={set}
                  script={script}
                  // Fit a phone without scrolling sideways: a finger on a
                  // cell writes. The right margin there is a strip to scroll
                  // the page by.
                  minColumnWidth="0px"
                  nHeader="n"
                  // One 行 per row (あいうえお). Capped so cells stay the
                  // same size in every set instead of stretching to the page.
                  transpose
                  className={cn(
                    "max-md:pr-6",
                    set === "contracted" ? "max-w-72" : "max-w-md",
                  )}
                  renderKana={(kana) => (
                    <div
                      key={round}
                      className="relative aspect-square rounded-lg border bg-card"
                    >
                      <InkCanvas
                        label={`${SCRIPT_LABELS[script]} ${kana.romaji}（${kana.column || "a"} 行）書寫格`}
                        erasing={erasing}
                      />
                    </div>
                  )}
                />
              </section>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
