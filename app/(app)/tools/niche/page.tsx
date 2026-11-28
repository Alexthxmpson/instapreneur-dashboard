import type { Metadata } from "next";
import NicheTool from "@/components/NicheTool";
import { FACE_OPTIONS, TIME_OPTIONS } from "@/lib/niche";

export const metadata: Metadata = { title: "Niche picker | Instapreneur" };

export default function NichePage() {
  return (
    <>
      <NicheTool timeOptions={[...TIME_OPTIONS]} faceOptions={[...FACE_OPTIONS]} />
    </>
  );
}
