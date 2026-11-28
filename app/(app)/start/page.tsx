import type { Metadata } from "next";
import StartFlow from "@/components/ai/StartFlow";
import s from "@/components/ai/ui.module.css";
import { onboardingFile } from "@/lib/ai/content";
import { onboardingFacts, readOnboarding } from "@/lib/ai/member";

export const metadata: Metadata = { title: "Start | Instapreneur" };
export const dynamic = "force-dynamic";

export default async function StartPage() {
  const [file, saved, facts] = await Promise.all([onboardingFile(), readOnboarding(), onboardingFacts()]);
  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1>
          Get to <em>know</em> you
        </h1>
        <p className={s.lead}>
          A few questions about you, your account and your week. Your answers stay in your dashboard and feed your
          strategy, your voice and the coach. Stop any time and pick up where you left off.
        </p>
      </header>
      <StartFlow file={file} saved={saved} justStarting={facts.justStarting} prefill={facts.prefill} />
    </div>
  );
}
