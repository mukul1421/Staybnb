"use client";

import Link from "next/link";
import { GlobeIcon } from "@/components/icons";
import { useUi } from "@/stores/ui";

const COLUMNS = {
  Support: ["Help Centre", "Stay protection", "Anti-discrimination", "Disability support", "Cancellation options", "Report neighbourhood concern"],
  Hosting: ["Staybnb your home", "Protection for Hosts", "Hosting resources", "Community forum", "Hosting responsibly"],
  Staybnb: ["Newsroom", "Careers", "Investors", "Gift cards"],
};

export const comingSoon = (feature: string) => `/coming-soon?feature=${encodeURIComponent(feature)}`;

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
                {links.map((label) => (
                  <li key={label}>
                    <Link href={label === "Staybnb your home" ? "/hosting" : comingSoon(label)} className="hover:underline">{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-6">
          <p>
            © {new Date().getFullYear()} Staybnb
            {["Privacy", "Terms", "Your Privacy Choices"].map((label) => (
              <span key={label}> · <Link href={comingSoon(label)} className="hover:underline">{label}</Link></span>
            ))}
            <span className="mt-1 block text-muted">A student project inspired by Airbnb. Not affiliated with or endorsed by Airbnb, Inc.</span>
          </p>
          <div className="flex items-center gap-4 font-semibold">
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
