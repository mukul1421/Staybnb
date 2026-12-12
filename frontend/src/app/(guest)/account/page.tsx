import type { Metadata } from "next";
import { Account } from "@/components/layout/Account";
import { RequireLogin } from "@/components/layout/RequireLogin";

export const metadata: Metadata = { title: "Profile" };

export default function AccountPage() {
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-10">
      <RequireLogin title="Profile" message="Log in to see your account."><Account /></RequireLogin>
    </main>
  );
}
