import type { Metadata } from "next";
import { cookies } from "next/headers";

import { KanaChart } from "@/components/chart/kana-chart";
import { CHART_FONT_COOKIE, parseChartFont } from "@/lib/chart-font-cookie";

export const metadata: Metadata = {
  title: "五十音表（片假名）| HiraGonna",
};

export default async function ChartPage() {
  const font = parseChartFont((await cookies()).get(CHART_FONT_COOKIE)?.value);
  return <KanaChart script="katakana" initialFont={font} />;
}
