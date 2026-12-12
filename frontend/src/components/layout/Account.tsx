"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/misc";
import { useSession, useUser } from "@/hooks/useAuth";

/** The phone version of the account menu. */
export function Account() {
  const { user } = useUser();
  const { logout } = useSession();
  const router = useRouter();
  if (!user) return null;
  const links = [
    ["Trips", "/trips"],
    ["Wishlists", "/wishlists"],
    ["Notifications", "/notifications"],
    [user.is_host ? "Switch to hosting" : "Become a host", "/hosting"],
  ];
  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-[32px] font-semibold">Profile</h1>
      <div className="mb-6 flex items-center gap-4 rounded-2xl border border-hair p-6 shadow-card">
        <Avatar name={user.name} src={user.avatar_url} size={64} />
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{user.name}</h2>
          <p className="truncate text-muted">{user.email}</p>
        </div>
      </div>
      <nav aria-label="Account" className="mb-8 divide-y divide-hair">
        {links.map(([label, href]) => (
          <Link key={href} href={href} className="flex items-center justify-between py-4">{label} <ChevronRight width={16} height={16} /></Link>
        ))}
      </nav>
      <Button look="outline" loading={logout.isPending} onClick={() => logout.mutate(undefined, { onSuccess: () => router.push("/") })}>
        Log out
      </Button>
    </div>
  );
}
