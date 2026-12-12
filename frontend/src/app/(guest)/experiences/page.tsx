import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/ComingSoon";

export const metadata: Metadata = { title: "Experiences" };

export default function ExperiencesPage() {
  return <ComingSoon feature="Experiences">Cooking classes, sunrise hikes and workshops hosted by locals.</ComingSoon>;
}
