"use client";

import Link from "next/link";
import { GlobeIcon } from "@/components/icons";
import { useUi } from "@/stores/ui";
import { ThemeToggle } from "./ThemeToggle";

const COLUMNS: Record<string, [string, string][]> = {
  Support: [
    ["Help Centre", "/help"],
    ["Cancellation options", "/help/cancellation"],
    ["Report a problem", "/help/safety"],
    ["Accessibility", "/help/accessibility"],
  ],
  Hosting: [
    ["Staybnb your home", "/hosting"],
    ["Hosting resources", "/help/hosting"],
    ["Reviews", "/help/reviews"],
  ],
  Staybnb: [
    ["Booking a stay", "/help/booking"],
    ["Payments", "/help/payments"],
    ["Contacting your host", "/help/messages"],
  ],
};

export function Footer() {
  const { currency, setCurrency } = useUi();
  return (
    <footer className="mt-12 border-t border-line bg-soft text-sm max-md:pb-20">
      <div className="mx-auto max-w-[1760px] px-6 lg:px-12">
        <div className="grid gap-8 py-12 md:grid-cols-3">
          {Object.entries(COLUMNS).map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h3 className="mb-4 font-semibold">{title}</h3>
              <ul className="space-y-3">
                {links.map(([label, href]) => (
                  <li key={href}><Link href={href} className="hover:underline">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-6">
          <p>
            © {new Date().getFullYear()} Staybnb
            {" · "}<Link href="/help/privacy" className="hover:underline">Privacy</Link>
            {" · "}<Link href="/help/terms" className="hover:underline">Terms</Link>
            <span className="mt-1 block text-muted">A student project inspired by Airbnb. Not affiliated with or endorsed by Airbnb, Inc.</span>
          </p>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <ThemeToggle className="flex items-center gap-2 hover:underline" />
            <span className="flex items-center gap-2"><GlobeIcon width={18} height={18} /> English (IN)</span>
            <button type="button" className="hover:underline" onClick={() => setCurrency(currency === "INR" ? "USD" : "INR")} aria-label={`Prices shown in ${currency}. Switch currency`}>
              {currency === "INR" ? "₹ INR" : "$ USD"}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
