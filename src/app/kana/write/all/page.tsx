import type { Metadata } from "next";
import { Suspense } from "react";

import { KanaIndex } from "@/components/writing/kana-index";

export const metadata: Metadata = {
  title: "全部假名（書寫練習）| HiraGonna",
};

export default function AllKanaPage() {
  // KanaIndex reads the query (useSearchParams), which needs a boundary for
  // the page to prerender.
  return (
    <Suspense>
      <KanaIndex />
    </Suspense>
  );
}
