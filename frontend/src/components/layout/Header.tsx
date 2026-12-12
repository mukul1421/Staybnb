"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, type ComponentType, type SVGProps } from "react";
import { BalloonArt, BellArt, GlobeArt, HouseArt, LogoMark, SearchIcon } from "@/components/icons";
import { MobileSearch, SearchBar } from "@/components/search/SearchBar";
import { dateRange, guestSummary } from "@/lib/format";
import { fromSlug, readStay } from "@/lib/search";
import { AccountMenu } from "./AccountMenu";

const TABS: { label: string; href: string; Art: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { label: "All", href: "/", Art: GlobeArt },
  { label: "Homes", href: "/homes", Art: HouseArt },
  { label: "Experiences", href: "/experiences", Art: BalloonArt },
  { label: "Services", href: "/services", Art: BellArt },
];

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="Staybnb home" className="flex items-center gap-1.5 text-rausch">
      <LogoMark />
      <span className="hidden text-xl font-bold tracking-tight lg:block">staybnb</span>
    </Link>
  );
}

function ProductTabs({ path }: { path: string }) {
  return (
    <nav aria-label="Products" className="flex justify-center gap-6 lg:gap-9">
      {TABS.map(({ label, href, Art }) => {
        const active = path === href;
        return (
          <Link key={label} href={href} aria-current={active ? "page" : undefined}
            className={`group relative flex items-center gap-2 pb-2 text-sm ${active ? "font-semibold" : "text-muted hover:text-ink"} max-md:flex-col max-md:gap-0 max-md:text-xs`}>
            <Art className="transition-transform group-hover:scale-110 max-md:size-9" />
            {label}
            {active && <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-ink" />}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * On the product pages the header is tall, with tabs and the full search bar,
 * and shrinks on scroll. Elsewhere it starts as a small pill that expands.
 */
export function Header() {
  const path = usePathname();
  const params = useSearchParams();
  const isProductPage = TABS.some((tab) => tab.href === path);
  const [scrolled, setScrolled] = useState(false);
  const [opened, setOpened] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 30);
      setOpened(false);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);

  const slug = path.match(/^\/s\/([^/]+)/)?.[1];
  const search = readStay(params, slug ? fromSlug(slug) : "");
  const expanded = opened || (isProductPage && !scrolled);
  const guests = search.adults + search.children;
  const summary = [
    search.location.split(",")[0] || "Anywhere",
    search.checkin && search.checkout ? dateRange(search.checkin, search.checkout) : "Anytime",
    guests ? guestSummary(search) : "Add guests",
  ];

  return (
    <>
      <div aria-hidden="true" className={isProductPage ? "h-[140px] md:h-[186px]" : "h-20"} />
      <header className={`fixed inset-x-0 top-0 z-30 border-b border-hair bg-surface transition-[height] duration-200 ${
        expanded ? "md:h-[186px] md:bg-gradient-to-b md:from-surface md:from-40% md:to-[#f8f8f8]" : "md:h-20"}`}>
        <div className="mx-auto hidden h-20 max-w-[1760px] grid-cols-[1fr_auto_1fr] items-center px-6 md:grid lg:px-12">
          <Logo />
          {expanded ? <ProductTabs path={path} /> : (
            <button type="button" aria-label="Edit search" onClick={() => setOpened(true)} className="flex h-12 items-center rounded-full border border-line pr-2 pl-3 text-sm font-medium shadow-pill transition hover:shadow-card">
              <HouseArt width={30} height={30} />
              <span className="max-w-40 truncate px-3">{summary[0]}</span>
              <span className="border-x border-line px-4">{summary[1]}</span>
              <span className="px-4">{summary[2]}</span>
              <span className="grid size-8 place-items-center rounded-full bg-rausch text-white"><SearchIcon width={14} height={14} /></span>
            </button>
          )}
          <div className="flex justify-end"><AccountMenu mode="guest" /></div>
        </div>
        {expanded && (
          <div className="hidden animate-fade px-6 pt-2 md:block">
            {/* Remounting on a new URL resets unsaved edits. */}
            <SearchBar key={`${path}?${params}`} initial={search} initialPanel={opened ? "where" : null} onSearch={() => setOpened(false)} />
          </div>
        )}

        <div className="px-6 pt-3 md:hidden">
          <button type="button" onClick={() => setMobileOpen(true)} className="flex h-14 w-full items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold shadow-pill">
            <SearchIcon width={15} height={15} />
            {slug ? summary.slice(0, 2).join(" · ") : "Start your search"}
          </button>
          <div className="pt-3">{isProductPage && <ProductTabs path={path} />}</div>
        </div>
      </header>
      {opened && <div aria-hidden="true" onClick={() => setOpened(false)} className="fixed inset-0 z-20 hidden animate-fade bg-black/25 md:block" />}
      {mobileOpen && <MobileSearch initial={search} onClose={() => setMobileOpen(false)} />}
    </>
  );
}
