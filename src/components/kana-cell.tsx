import * as React from "react"

import { toKatakana, type Kana } from "@/lib/hiragana"
import { cn } from "@/lib/utils"

/** A kana chart cell: the kana (with its katakana when `paired`) and romaji. */
export function KanaCell({
  kana,
  paired = false,
  fontClass,
  className,
  ...props
}: {
  kana: Kana
  paired?: boolean
  fontClass: string
} & Omit<React.ComponentProps<"button">, "children">) {
  return (
    <button
      type="button"
      className={cn(
        "flex w-full cursor-pointer flex-col items-center gap-0.5 rounded-lg border bg-card px-1 py-2 transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
      {...props}
    >
      <span
        lang="ja"
        className={cn(
          "flex items-baseline gap-1.5 leading-none",
          paired && kana.set === "contracted" ? "text-xl" : "text-2xl",
          fontClass
        )}
      >
        {paired ? (
          <>
            <span>{kana.kana}</span>
            <span>{toKatakana(kana.kana)}</span>
          </>
        ) : (
          kana.kana
        )}
      </span>
      <span className="text-2xs text-muted-foreground">{kana.romaji}</span>
    </button>
  )
}

/** Column width that fits a paired cell of this set. */
export const pairedColumnWidth = (set: Kana["set"]) =>
  set === "contracted" ? "5.5rem" : "4.5rem"
