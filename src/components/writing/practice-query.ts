import { KANA_SETS, type Kana, type KanaSet } from "@/lib/hiragana"

/** Sets with a hiragana–katakana pair (外来語音 is katakana-only). */
export const PAIRED_SETS: KanaSet[] = ["basic", "voiced", "contracted"]
const PAIRED_KANA: Kana[] = PAIRED_SETS.flatMap((set) => KANA_SETS[set])

export type Mode = "trace" | "recall"
export const MODE_LABELS: Record<Mode, string> = {
  trace: "描字",
  recall: "默寫",
}

export const WRITE_PATH = "/kana/write"
export const ALL_KANA_PATH = "/kana/write/all"

/**
 * Writing-practice state lives in the query string, shared by the pads
 * (/kana/write) and the 全部假名 grid (/kana/write/all), so a refresh, a
 * bookmark or the back button restores it:
 *   kana=ほ      the pair being practised (hiragana; default あ)
 *   mode=recall  默寫 (no trace guide) instead of 描字
 */
export type PracticeQuery = Record<string, string | string[] | undefined>

export function parsePracticeQuery(query: PracticeQuery) {
  const kana = PAIRED_KANA.find((k) => k.kana === query.kana) ?? PAIRED_KANA[0]
  const mode: Mode = query.mode === "recall" ? "recall" : "trace"
  return { kana, mode }
}

/** `path` with the practice query for `kana` and `mode` (defaults omitted). */
export function practiceHref(path: string, kana: Kana, mode: Mode): string {
  const query = new URLSearchParams()
  if (kana.kana !== PAIRED_KANA[0].kana) query.set("kana", kana.kana)
  if (mode === "recall") query.set("mode", "recall")
  const qs = query.toString()
  return qs ? `${path}?${qs}` : path
}
