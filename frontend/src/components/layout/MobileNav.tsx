"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChatIcon, HeartIcon, SearchIcon, TripsIcon, UserIcon } from "@/components/icons";
import { useUser } from "@/hooks/useAuth";
import { useHiddenOnScroll } from "@/hooks/useHiddenOnScroll";
import { useUnread } from "@/hooks/useMessages";
import { useUi } from "@/stores/ui";

const ITEM = "flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium";

/** Bottom tab bar for phones. Pages with their own bottom bar hide it. */
export function MobileNav() {
  const path = usePathname();
  const { user } = useUser();
  const hidden = useHiddenOnScroll();
  const unread = useUnread("guest");
  const openLogin = useUi((state) => state.openLogin);
  if (path.startsWith("/rooms/") || path.startsWith("/book/")) return null;

  const tabs = [
    { label: "Explore", href: "/", Icon: SearchIcon, active: path === "/" || path === "/homes" || path.startsWith("/s/") },
    { label: "Wishlists", href: "/wishlists", Icon: HeartIcon, active: path.startsWith("/wishlists") },
    ...(user ? [
      { label: "Trips", href: "/trips", Icon: TripsIcon, active: path.startsWith("/trips") },
      { label: unread ? `Messages (${unread})` : "Messages", href: "/messages", Icon: ChatIcon, active: path.startsWith("/messages") },
      { label: "Profile", href: "/account", Icon: UserIcon, active: path === "/account" },
    ] : []),
  ];
  return (
    <nav aria-label="Main" className={`fixed inset-x-0 bottom-0 z-30 flex border-t border-hair bg-surface transition-transform duration-300 ease-glide focus-within:translate-y-0 md:hidden ${hidden ? "translate-y-full" : ""}`}>
      {tabs.map(({ label, href, Icon, active }) => (
        <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`${ITEM} ${active ? "text-rausch" : "text-muted"}`}>
          <Icon width={22} height={22} />{label}
        </Link>
      ))}
      {!user && <button type="button" onClick={() => openLogin()} className={`${ITEM} text-muted`}><UserIcon width={22} height={22} />Log in</button>}
    </nav>
  );
}
