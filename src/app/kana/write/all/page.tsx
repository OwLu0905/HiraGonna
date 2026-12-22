import type { Metadata } from "next";

import { KanaIndex } from "@/components/writing/kana-index";
import type { PracticeQuery } from "@/components/writing/practice-query";

export const metadata: Metadata = {
  title: "全部假名（書寫練習）| HiraGonna",
};

export default async function AllKanaPage({
  searchParams,
}: {
  searchParams: Promise<PracticeQuery>;
}) {
  // Read on the server, not with useSearchParams (see /kana/write).
  return <KanaIndex query={await searchParams} />;
}
