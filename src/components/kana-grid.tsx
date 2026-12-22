import * as React from "react"

import {
  findKana,
  GRID_DEFS,
  SCRIPT_SETS,
  SET_LABELS,
  type Kana,
  type KanaSet,
  type Script,
} from "@/lib/hiragana"
import { cn } from "@/lib/utils"

interface KanaGridProps {
  set?: KanaSet
  script?: Script
  renderKana: (kana: Kana) => React.ReactNode
  /** Minimum width of each kana column (CSS length). */
  minColumnWidth?: string
  /** Header of the ん column; defaults to the kana itself. */
  nHeader?: string
  /**
   * Below md, swap the axes (母音 across, 子音 down) so the table fits a phone
   * without scrolling sideways. CSS only, so cells keep their state when the
   * screen rotates.
   */
  transposeOnMobile?: boolean
  /**
   * Swap the axes on every screen: each row is one 行 (あいうえお, かきくけこ,
   * …), the way kana are usually listed. Columns keep minColumnWidth and
   * scroll sideways if they don't fit.
   */
  transpose?: boolean
  className?: string
}

/**
 * Gojūon-style layout for one kana set: consonant columns (行) on the x-axis,
 * vowel rows (段) on the y-axis; the basic set adds a final column for ん/ン.
 */
export function KanaGrid({
  set = "basic",
  script = "hiragana",
  renderKana,
  minColumnWidth = "3.5rem",
  nHeader,
  transposeOnMobile = false,
  transpose = false,
  className,
}: KanaGridProps) {
  const def = GRID_DEFS[set]
  const kanaN = SCRIPT_SETS[script].basic.find((k) => k.column === "n-syllabic")!
  const columnCount = def.columns.length + (def.includeN ? 1 : 0)

  const columnHeaderClass = cn(
    "pb-1 text-center font-mono text-xs text-muted-foreground",
    transposeOnMobile && "max-md:self-center max-md:pr-2 max-md:pb-0",
    transpose && "self-center pr-2 pb-0"
  )

  return (
    <div className={cn("overflow-x-auto", className)}>
      <div
        role="table"
        aria-label={`五十音表 ${SET_LABELS[set]}`}
        className={cn(
          "grid min-w-max grid-cols-(--kana-cols) gap-1.5",
          transposeOnMobile &&
            "max-md:min-w-0 max-md:grid-flow-col max-md:grid-cols-(--kana-cols-t) max-md:grid-rows-(--kana-rows-t)",
          transpose &&
            "min-w-0 grid-flow-col grid-cols-(--kana-cols-t) grid-rows-(--kana-rows-t)"
        )}
        style={
          {
            "--kana-cols": `auto repeat(${columnCount}, minmax(${minColumnWidth}, 1fr))`,
            "--kana-cols-t": `auto repeat(${def.vowels.length}, minmax(${transpose ? minColumnWidth : "0"}, 1fr))`,
            "--kana-rows-t": `repeat(${columnCount + 1}, auto)`,
          } as React.CSSProperties
        }
      >
        <div role="columnheader" />
        {def.headers.map((header, i) => (
          <div
            role="columnheader"
            key={def.columns[i]}
            className={columnHeaderClass}
          >
            {header}
          </div>
        ))}
        {def.includeN && (
          <div
            role="columnheader"
            className={columnHeaderClass}
          >
            {nHeader ?? kanaN.kana}
          </div>
        )}
        {def.vowels.map((vowel, rowIndex) => (
          <div role="row" key={vowel} className="contents">
            <div
              role="rowheader"
              className={cn(
                "flex items-center pr-2 font-mono text-xs text-muted-foreground",
                transposeOnMobile && "max-md:justify-center max-md:pr-0 max-md:pb-1",
                transpose && "justify-center pr-0 pb-1"
              )}
            >
              {vowel}
            </div>
            {def.columns.map((column) => {
              const kana = findKana(column, vowel, script, set)
              return kana ? (
                <div role="cell" key={column}>
                  {renderKana(kana)}
                </div>
              ) : (
                <div role="cell" key={column} aria-hidden />
              )
            })}
            {def.includeN &&
              (rowIndex === 0 ? (
                <div role="cell">{renderKana(kanaN)}</div>
              ) : (
                <div role="cell" aria-hidden />
              ))}
          </div>
        ))}
      </div>
    </div>
  )
}
