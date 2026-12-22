"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { KanaPicker } from "@/components/writing/kana-picker"
import {
  PAIRED_SETS,
  parsePracticeQuery,
  practiceHref,
  WRITE_PATH,
  type PracticeQuery,
} from "@/components/writing/practice-query"
import { Button } from "@/components/ui/button"

/** /kana/write/all: every pair; picking one opens it in the writing pads. */
export function KanaIndex({ query }: { query: PracticeQuery }) {
  const router = useRouter()
  const { kana, mode } = parsePracticeQuery(query)

  return (
    <div className="flex flex-1 justify-center">
      <div className="flex w-full max-w-4xl flex-col gap-4 md:gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-gothic text-2xl font-semibold">全部假名</h1>
            <p className="text-sm text-muted-foreground">
              點一組假名開始練習書寫。
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={practiceHref(WRITE_PATH, kana, mode)} />}
          >
            <ChevronLeft />
            返回書寫
          </Button>
        </div>
        <KanaPicker
          sets={PAIRED_SETS}
          current={kana}
          onPick={(picked) =>
            router.push(practiceHref(WRITE_PATH, picked, mode))
          }
        />
      </div>
    </div>
  )
}
