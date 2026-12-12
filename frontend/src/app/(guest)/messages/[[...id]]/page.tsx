import type { Metadata } from "next";
import { RequireLogin } from "@/components/layout/RequireLogin";
import { Inbox } from "@/components/messages/Inbox";

export const metadata: Metadata = { title: "Messages" };

/** /messages and /messages/12 share a page, so the list stays put between threads. */
export default async function MessagesPage({ params }: PageProps<"/messages/[[...id]]">) {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-10">
      <RequireLogin title="Messages" message="Log in to read your messages.">
        <Inbox role="guest" openId={id ? Number(id[0]) : null} />
      </RequireLogin>
    </main>
  );
}
