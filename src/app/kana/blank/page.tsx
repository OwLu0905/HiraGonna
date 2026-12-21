import type { Metadata } from "next";

import { BlankChart } from "@/components/writing/blank-chart";

export const metadata: Metadata = {
  title: "空白五十音表 | HiraGonna",
};

export default function BlankChartPage() {
  return <BlankChart />;
}
