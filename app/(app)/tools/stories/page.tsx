import type { Metadata } from "next";
import StoriesTool from "@/components/ai/StoriesTool";
import s from "@/components/ai/ui.module.css";

export const metadata: Metadata = { title: "Stories | Instapreneur" };

export default function StoriesPage() {
  return (
    <div className={`${s.page} ${s.wide}`}>
      <header className={s.head}>
        <h1>
          A week of <em>stories</em>
        </h1>
        <p className={s.lead}>
          One topic in: a story sequence in the AVR order (attention, value, relatable) and a plan for the next seven days.
        </p>
      </header>
      <StoriesTool />
    </div>
  );
}
