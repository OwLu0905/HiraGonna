import type { Metadata } from "next";

import type { PracticeQuery } from "@/components/writing/practice-query";
import { WritingPractice } from "@/components/writing/writing-practice";

export const metadata: Metadata = {
  title: "書寫練習（平假名・片假名）| HiraGonna",
};

export default async function WritePage({
  searchParams,
}: {
  searchParams: Promise<PracticeQuery>;
}) {
  // Read the query here rather than with useSearchParams in the client: that
  // needs a Suspense boundary, which left the page blank on iPad.
  const query = await searchParams;
  // A link to another kana (e.g. from 全部假名) starts fresh.
  return (
    <WritingPractice key={`${query.kana}|${query.mode}`} query={query} />
  );
}
