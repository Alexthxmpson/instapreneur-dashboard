import type { Metadata } from "next";
import HooksTool from "@/components/ai/HooksTool";
import s from "@/components/ai/ui.module.css";

export const metadata: Metadata = { title: "Hooks and captions | Instapreneur" };

export default function HooksPage() {
  return (
    <div className={`${s.page} ${s.wide}`}>
      <header className={s.head}>
        <h1>
          Hooks and <em>captions</em>
        </h1>
        <p className={s.lead}>
          One idea in: five hooks and a caption in each of the four types, written in your voice from voice.md.
        </p>
      </header>
      <HooksTool />
    </div>
  );
}
