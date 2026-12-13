"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "@/components/icons";
import { GuestReviews } from "@/components/reviews/GuestReviews";
import { Button } from "@/components/ui/Button";
import { useSession, useUser } from "@/hooks/useAuth";
import { ProfileForm } from "./ProfileForm";
import { ThemeToggle } from "./ThemeToggle";

/** Edit your profile. On phones it doubles as the account menu. */
export function Account() {
  const { user } = useUser();
  const { logout } = useSession();
  const router = useRouter();
  if (!user) return null;
  const links = [
    ["Trips", "/trips"],
    ["Wishlists", "/wishlists"],
    ["Notifications", "/notifications"],
    ["Help Centre", "/help"],
    [user.is_host ? "Switch to hosting" : "Become a host", "/hosting"],
  ];
  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-[32px] font-semibold">Profile</h1>
      <ProfileForm user={user} />
      <section className="mt-8 border-t border-hair pt-8">
        <h2 className="mb-4 text-[22px] font-semibold">Reviews from hosts</h2>
        <GuestReviews url="/me/reviews" empty="Hosts can review you after a stay. Their reviews will appear here." />
      </section>
      <nav aria-label="Account" className="my-8 divide-y divide-hair border-t border-hair">
        {links.map(([label, href]) => (
          <Link key={href} href={href} className="flex items-center justify-between py-4">{label} <ChevronRight width={16} height={16} /></Link>
        ))}
        <ThemeToggle className="flex w-full items-center gap-2 py-4" />
      </nav>
      <Button look="soft" loading={logout.isPending} onClick={() => logout.mutate(undefined, { onSuccess: () => router.push("/") })}>
        Log out
      </Button>
    </div>
  );
}
