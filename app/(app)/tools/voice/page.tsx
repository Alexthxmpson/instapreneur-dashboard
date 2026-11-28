import type { Metadata } from "next";
import VoiceTool from "@/components/ai/VoiceTool";
import s from "@/components/ai/ui.module.css";
import { readStrategy } from "@/lib/ai/member";

export const metadata: Metadata = { title: "Voice | Instapreneur" };
export const dynamic = "force-dynamic";

export default async function VoicePage() {
  const files = await readStrategy();
  return (
    <div className={`${s.page} ${s.wide}`}>
      <header className={s.head}>
        <h1>
          Your <em>voice</em>
        </h1>
        <p className={s.lead}>
          Paste 2 to 5 things you wrote or said yourself. You get voice.md, a profile of how you really sound that every
          tool and your own Claude write from.
        </p>
      </header>
      <VoiceTool hasVoice={Boolean(files["voice.md"].trim())} />
    </div>
  );
}
