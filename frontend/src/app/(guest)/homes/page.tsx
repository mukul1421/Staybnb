import type { Metadata } from "next";
import { HomesFeed } from "@/components/home/HomesFeed";

export const metadata: Metadata = { title: "Homes" };

export default function HomesPage() {
  return <HomesFeed />;
}
