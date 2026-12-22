import { KanaCell, pairedColumnWidth } from "@/components/kana-cell"
import { KanaGrid } from "@/components/kana-grid"
import { SET_LABELS, toKatakana, type Kana, type KanaSet } from "@/lib/hiragana"

/**
 * Every hiragana–katakana pair, one 行 per row (あいうえお, かきくけこ, …); picking one opens it in
 * the writing pads.
 */
export function KanaPicker({
  sets,
  current,
  onPick,
}: {
  sets: KanaSet[]
  /** The kana last practised, marked in the grid. */
  current: Kana
  onPick: (kana: Kana) => void
}) {
  const renderKana = (kana: Kana) => (
    <KanaCell
      kana={kana}
      paired
      fontClass="font-kyokasho font-semibold"
      aria-label={`${kana.kana}・${toKatakana(kana.kana)}（${kana.romaji}）`}
      aria-current={kana.kana === current.kana || undefined}
      onClick={() => onPick(kana)}
      className="aria-[current]:border-foreground/40"
    />
  )

  return (
    <div className="flex flex-col gap-8">
      {sets.map((set) => (
        <section key={set} className="flex flex-col gap-1.5">
          <h3 className="text-sm font-medium text-muted-foreground">
            {SET_LABELS[set]}
          </h3>
          <KanaGrid
            set={set}
            script="hiragana"
            minColumnWidth={pairedColumnWidth(set)}
            // One 行 per row (あいうえお), capped so cells don't stretch.
            transpose
            className={set === "contracted" ? "max-w-md" : "max-w-xl"}
            renderKana={renderKana}
          />
        </section>
      ))}
    </div>
  )
}
