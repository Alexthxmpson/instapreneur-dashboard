import type { Metadata } from "next";
import ScorecardTool from "@/components/ScorecardTool";

export const metadata: Metadata = { title: "Post check | Instapreneur" };

export default async function PostCheckPage({ searchParams }: { searchParams: Promise<{ niche?: string }> }) {
  const { niche } = await searchParams;
  return (
    <>
      <ScorecardTool initialNiche={typeof niche === "string" ? niche.slice(0, 200) : ""} />
    </>
  );
}
