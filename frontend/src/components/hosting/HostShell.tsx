"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CalendarIcon, ChatIcon, HomeIcon, MenuIcon, TripsIcon } from "@/components/icons";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { Logo } from "@/components/layout/Header";
import { Skeleton } from "@/components/ui/misc";
import { useUser } from "@/hooks/useAuth";
import { useUnread } from "@/hooks/useMessages";
import { HostLanding } from "./HostLanding";

const TABS = [
  { label: "Today", href: "/hosting", Icon: TripsIcon },
  { label: "Calendar", href: "/hosting/calendar", Icon: CalendarIcon },
  { label: "Listings", href: "/hosting/listings", Icon: HomeIcon },
  { label: "Messages", href: "/hosting/messages", Icon: ChatIcon },
  { label: "Menu", href: "/hosting/menu", Icon: MenuIcon },
];

export function HostShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { user, isLoading } = useUser();
  const unread = useUnread("host");
  if (!isLoading && !user?.is_host) return <HostLanding />;
  const tabs = (user ? TABS : []).map((tab) => ({
    ...tab,
    label: tab.label === "Messages" && unread ? `Messages (${unread})` : tab.label,
    current: tab.href === "/hosting" ? path === tab.href : path.startsWith(tab.href),
  }));

  return (
    <>
      <header className="sticky top-0 z-30 grid h-20 grid-cols-[1fr_auto_1fr] items-center border-b border-hair bg-surface px-6 lg:px-12">
        <Logo href="/hosting" />
        <nav aria-label="Hosting" className="hidden gap-2 md:flex">
          {tabs.map(({ label, href, current }) => (
            <Link
              key={href}
              href={href}
              aria-current={current ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-medium hover:bg-soft ${current ? "bg-soft text-ink" : "text-muted"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="col-start-3 flex justify-end"><AccountMenu mode="host" /></div>
      </header>
      <main className="mx-auto max-w-[1280px] px-6 py-10 max-md:pb-28">
        {isLoading ? <Skeleton className="h-64" /> : children}
      </main>
      {tabs.length > 0 && (
        <nav aria-label="Hosting" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-hair bg-surface md:hidden">
          {tabs.map(({ label, href, Icon, current }) => (
            <Link
              key={href}
              href={href}
              aria-current={current ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${current ? "text-rausch" : "text-muted"}`}
            >
              <Icon width={22} height={22} />{label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
