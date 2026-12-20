import { ChevronLeft, ChevronRight } from "lucide-react"

import { StrokePlayer } from "@/components/chart/stroke-player"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { SCRIPT_LABELS, toKatakana, type Kana } from "@/lib/hiragana"

/**
 * Side panel showing how to write a kana — both scripts when `paired`.
 * Rendered only from KanaChart, a client component.
 */
export function WritingSheet({
  kana,
  paired,
  sequence,
  onSelect,
  open,
  onOpenChange,
}: {
  kana: Kana | null
  paired: boolean
  /** Kana in chart order, for the previous / next buttons. */
  sequence: Kana[]
  onSelect: (kana: Kana) => void
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const glyphs = (k: Kana) =>
    paired ? `${k.kana}・${toKatakana(k.kana)}` : k.kana
  const index = kana ? sequence.findIndex((k) => k.kana === kana.kana) : -1
  const prev = index > 0 ? sequence[index - 1] : undefined
  const next =
    index >= 0 && index < sequence.length - 1 ? sequence[index + 1] : undefined

  const players = !kana
    ? []
    : paired
      ? [
          { label: SCRIPT_LABELS.hiragana, text: kana.kana },
          { label: SCRIPT_LABELS.katakana, text: toKatakana(kana.kana) },
        ]
      : [{ label: undefined, text: kana.kana }]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        {kana && (
          <>
            <SheetHeader className="pt-6">
              <SheetTitle className="font-gothic text-xl">
                <span lang="ja">{glyphs(kana)}</span>{" "}
                的寫法
              </SheetTitle>
              <SheetDescription>
                {kana.romaji}・按箭頭一筆一筆看，或按播放從頭寫一次。
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-col items-center gap-8 px-4 py-2">
              {players.map((p) => (
                <StrokePlayer key={p.text} text={p.text} label={p.label} />
              ))}
            </div>
            <nav
              aria-label="切換假名"
              className="mt-auto flex items-center justify-between px-4 pt-4"
            >
              <Button
                variant="ghost"
                size="sm"
                disabled={!prev}
                aria-label={prev ? `上一個字：${glyphs(prev)}` : "上一個字"}
                onClick={() => prev && onSelect(prev)}
              >
                <ChevronLeft />
                {prev && <span lang="ja">{glyphs(prev)}</span>}
              </Button>
              <span className="text-xs text-muted-foreground tabular-nums">
                {index + 1} / {sequence.length}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={!next}
                aria-label={next ? `下一個字：${glyphs(next)}` : "下一個字"}
                onClick={() => next && onSelect(next)}
              >
                {next && <span lang="ja">{glyphs(next)}</span>}
                <ChevronRight />
              </Button>
            </nav>
            <p className="p-4 pt-2 text-2xs text-muted-foreground">
              筆順圖：
              <a
                href="https://github.com/zhengkyl/strokesvg"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                strokesvg
              </a>
              （以 Klee One 字型繪製，SIL Open Font License）
            </p>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
