"use client";

import { ErrorState } from "@/components/ui/misc";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main className="mx-auto max-w-xl px-6 py-24"><ErrorState message="Something went wrong on this page." onRetry={reset} /></main>;
}
