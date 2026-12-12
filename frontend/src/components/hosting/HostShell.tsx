"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CalendarIcon, ChatIcon, HomeIcon, MenuIcon, TripsIcon } from "@/components/icons";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { Logo } from "@/components/layout/Header";
import { RequireLogin } from "@/components/layout/RequireLogin";
import { Button } from "@/components/ui/Button";
import { useSession, useUser } from "@/hooks/useAuth";
import { useUnread } from "@/hooks/useMessages";
import { errorMessage } from "@/lib/api";
import { useUi } from "@/stores/ui";

const TABS = [
  { label: "Today", href: "/hosting", Icon: TripsIcon },
  { label: "Calendar", href: "/hosting/calendar", Icon: CalendarIcon },
  { label: "Listings", href: "/hosting/listings", Icon: HomeIcon },
  { label: "Messages", href: "/hosting/messages", Icon: ChatIcon },
  { label: "Menu", href: "/hosting/menu", Icon: MenuIcon },
];

export function HostShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { user } = useUser();
  const unread = useUnread("host");
  const tabs = (user?.is_host ? TABS : []).map((tab) => ({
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
        <RequireLogin title="Hosting" message="Log in to manage your listings or start hosting.">
          <HostGate>{children}</HostGate>
        </RequireLogin>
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

const STEPS = [
  ["Tell us about your place", "Share some basic info, such as where it is and how many guests can stay."],
  ["Make it stand out", "Add 5 or more photos plus a title and description."],
  ["Finish up and publish", "Choose a starting price, check a few details, then publish your listing."],
];

/** Guests see an invitation to host instead of the dashboard. */
function HostGate({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const { becomeHost } = useSession();
  const toast = useUi((state) => state.toast);
  if (user?.is_host) return children;
  return (
    <div className="grid items-center gap-12 py-8 md:grid-cols-2">
      <div>
        <h1 className="mb-8 text-5xl leading-tight font-semibold">It&apos;s easy to get started on Staybnb</h1>
        <Button
          loading={becomeHost.isPending}
          onClick={() => becomeHost.mutate(undefined, { onError: (error) => toast(errorMessage(error)) })}
        >
          Become a host
        </Button>
      </div>
      <ol className="divide-y divide-line">
        {STEPS.map(([title, text], n) => (
          <li key={title} className="flex gap-5 py-6 text-lg">
            <span className="font-semibold">{n + 1}</span>
            <div>
              <h2 className="font-semibold">{title}</h2>
              <p className="text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
