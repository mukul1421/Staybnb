import Link from "next/link";
import { LogoMark } from "@/components/icons";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-start gap-4 px-6 py-24">
      <LogoMark width={56} height={56} className="text-rausch" />
      <h1 className="text-5xl font-semibold">We can&apos;t find that page</h1>
      <p className="text-lg text-muted">It may have moved, or the link might be wrong.</p>
      <Link href="/" className="mt-4 rounded-lg bg-ink px-6 py-3 font-semibold text-surface">Go to the homepage</Link>
    </main>
  );
}
