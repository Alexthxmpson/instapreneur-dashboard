import type { Metadata } from "next";
import CoachChat from "@/components/ai/CoachChat";
import s from "@/components/ai/ui.module.css";
import { aiReady } from "@/lib/ai/route";

export const metadata: Metadata = { title: "Ask Alex | Instapreneur" };
export const dynamic = "force-dynamic";

export default function CoachPage() {
  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1>
          Ask <em>Alex</em>
        </h1>
        <p className={s.lead}>
          A coach that knows the principles, the lessons, your strategy and your latest numbers, and compares you only
          with your own normal.
        </p>
      </header>
      <CoachChat hasKey={aiReady()} />
    </div>
  );
}
