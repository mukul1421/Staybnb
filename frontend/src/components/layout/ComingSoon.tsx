import Link from "next/link";
import { LogoMark } from "@/components/icons";

export function ComingSoon({ feature, children }: { feature: string; children?: string }) {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
      <LogoMark width={64} height={64} className="text-rausch" />
      <h1 className="mt-6 text-3xl font-semibold">{feature}</h1>
      <p className="mt-3 text-lg text-muted">{children ?? "This part of Staybnb isn't built yet."} Coming soon.</p>
      <Link href="/" className="mt-8 rounded-lg bg-ink px-6 py-3 font-semibold text-surface">Explore homes</Link>
    </main>
  );
}
