"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MenuIcon, UserIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/misc";
import { Popover } from "@/components/ui/Popover";
import { useSession, useUser } from "@/hooks/useAuth";
import { inboxPath, useUnread } from "@/hooks/useMessages";
import { useUi } from "@/stores/ui";
import { ThemeToggle } from "./ThemeToggle";

const ITEM = "block w-full px-4 py-3 text-left text-sm hover:bg-soft";

export function AccountMenu({ mode }: { mode: "guest" | "host" }) {
  const { user } = useUser();
  const { logout } = useSession();
  const { openLogin, toast } = useUi();
  const unread = useUnread(mode);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const close = () => setOpen(false);

  const links: [string, string][] = user
    ? [
        ["Wishlists", "/wishlists"],
        ["Trips", "/trips"],
        [unread ? `Messages (${unread})` : "Messages", inboxPath(mode)],
        ["Notifications", "/notifications"],
        ["Profile", "/account"],
        ...(user.is_host ? ([["Manage listings", "/hosting/listings"]] as [string, string][]) : []),
      ]
    : [];

  const switchLink: [string, string] = mode === "host"
    ? ["Switch to travelling", "/"]
    : [user?.is_host ? "Switch to hosting" : "Become a host", "/hosting"];

  return (
    <div className="flex items-center gap-2 lg:gap-3">
      <Link href={switchLink[1]} className="hidden rounded-full px-4 py-3 text-sm font-medium hover:bg-soft md:block">{switchLink[0]}</Link>
      {user ? (
        <Link href={mode === "host" ? "/hosting" : "/trips"} aria-label={`${user.name}, your trips`}><Avatar name={user.name} src={user.avatar_url} size={40} /></Link>
      ) : (
        <button type="button" aria-label="Log in" onClick={() => openLogin()} className="grid size-10 place-items-center rounded-full bg-fill hover:bg-hair"><UserIcon /></button>
      )}
      <div className="relative">
        <button type="button" aria-label={unread ? `Main menu, ${unread} unread messages` : "Main menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="relative grid size-10 place-items-center rounded-full bg-fill hover:bg-hair">
          <MenuIcon width={18} height={18} />
          {unread > 0 && <span className="absolute top-0 right-0 size-3 rounded-full border-2 border-surface bg-rausch" />}
        </button>
        {open && (
          <Popover onClose={close} className="top-12 right-0 w-60 overflow-hidden rounded-xl! py-2">
            <nav aria-label="Account" onClick={close}>
              {links.map(([label, href]) => <Link key={label} href={href} className={`${ITEM} font-medium`}>{label}</Link>)}
              {links.length > 0 && <hr className="my-2 border-hair" />}
              <Link href={switchLink[1]} className={ITEM}>{switchLink[0]}</Link>
              <Link href="/help" className={ITEM}>Help Centre</Link>
              <ThemeToggle className={`${ITEM} flex! items-center gap-2`} />
              <hr className="my-2 border-hair" />
              {user ? (
                <button type="button" className={ITEM} onClick={() => logout.mutate(undefined, { onSuccess: () => { router.push("/"); toast("You're logged out"); } })}>Log out</button>
              ) : (
                <button type="button" className={`${ITEM} font-medium`} onClick={() => openLogin()}>Log in or sign up</button>
              )}
            </nav>
          </Popover>
        )}
      </div>
    </div>
  );
}
