import type { Metadata } from "next";
import StrategyEditor from "@/components/ai/StrategyEditor";
import s from "@/components/ai/ui.module.css";
import { readOnboarding, readStrategy } from "@/lib/ai/member";
import { aiReady } from "@/lib/ai/route";

export const metadata: Metadata = { title: "Strategy | Instapreneur" };
export const dynamic = "force-dynamic";

export default async function StrategyPage() {
  const [files, onboarding] = await Promise.all([readStrategy(), readOnboarding()]);
  const hasAnswers = Boolean(onboarding && Object.values(onboarding.answers).some((a) => (Array.isArray(a) ? a.length : a.trim())));
  return (
    <div className={`${s.page} ${s.wide}`}>
      <header className={s.head}>
        <h1>
          Your <em>strategy</em>
        </h1>
        <p className={s.lead}>
          Three files built from your answers and your numbers: your strategy, how you sound, and your do&apos;s and
          don&apos;ts. The coach, every tool and your own Claude read them.
        </p>
      </header>
      <StrategyEditor initial={files} hasAnswers={hasAnswers} hasKey={aiReady()} />
    </div>
  );
}
