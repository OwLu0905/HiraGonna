import type { Metadata } from "next";
import { Suspense } from "react";

import { WritingPractice } from "@/components/writing/writing-practice";

export const metadata: Metadata = {
  title: "書寫練習（平假名・片假名）| HiraGonna",
};

export default function WritePage() {
  // WritingPractice reads the query (useSearchParams), which needs a boundary
  // for the page to prerender.
  return (
    <Suspense>
      <WritingPractice />
    </Suspense>
  );
}
