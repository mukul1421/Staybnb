import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCallback } from "@/components/login/AuthReturn";

export const metadata: Metadata = { title: "Logging in", robots: { index: false } };

export default function Page() {
  return <Suspense><AuthCallback /></Suspense>;
}
