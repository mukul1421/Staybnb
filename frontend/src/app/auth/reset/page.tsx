import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPassword } from "@/components/login/AuthReturn";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default function Page() {
  return <Suspense><ResetPassword /></Suspense>;
}
