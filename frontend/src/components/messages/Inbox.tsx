"use client";

import { format, isToday } from "date-fns";
import Link from "next/link";
import { Avatar, EmptyState, ErrorState, Skeleton } from "@/components/ui/misc";
import { inboxPath, useInbox } from "@/hooks/useMessages";
import { errorMessage } from "@/lib/api";
import { firstName, parseUtc } from "@/lib/format";
import type { Conversation, Role } from "@/lib/types";
import { ThreadView } from "./ThreadView";

const EMPTY: Record<Role, string> = {
  guest: "When you contact a host or send a booking request, your messages will appear here.",
  host: "When guests write to you or send a booking request, their messages will appear here.",
};

/** List on the left, open thread on the right. Phones show one at a time. */
export function Inbox({ role, openId }: { role: Role; openId: number | null }) {
  const { data, error, refetch } = useInbox(role);
  return (
    <div className="grid gap-8 md:grid-cols-[340px_1fr]">
      <section aria-label="Conversations" className={openId ? "max-md:hidden" : ""}>
        <h1 className="mb-6 text-[32px] font-semibold">Messages</h1>
        {error && !data && <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />}
        {!data && !error && <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>}
        {data?.length === 0 && <EmptyState title="No messages yet">{EMPTY[role]}</EmptyState>}
        <ul className="space-y-1">
          {data?.map((item) => (
            <li key={item.id}><InboxRow item={item} role={role} isOpen={item.id === openId} /></li>
          ))}
        </ul>
      </section>
      {openId ? (
        <ThreadView key={openId} id={openId} backHref={inboxPath(role)} />
      ) : (
        data && data.length > 0 && (
          <p className="grid min-h-[60vh] place-items-center rounded-2xl border border-hair text-muted max-md:hidden">
            Choose a conversation to read it
          </p>
        )
      )}
    </div>
  );
}

function sentAt(timestamp: string): string {
  const date = parseUtc(timestamp);
  return format(date, isToday(date) ? "h:mm aaa" : "d MMM");
}

function InboxRow({ item, role, isOpen }: { item: Conversation; role: Role; isOpen: boolean }) {
  const isUnread = item.unread > 0;
  return (
    <Link
      href={`${inboxPath(role)}/${item.id}`}
      aria-current={isOpen ? "page" : undefined}
      className={`flex gap-4 rounded-xl p-3 hover:bg-soft ${isOpen ? "bg-soft" : ""}`}
    >
      <Avatar name={item.other_name} src={item.other_avatar} />
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2">
          <h2 className={isUnread ? "font-bold" : "font-medium"}>{firstName(item.other_name)}</h2>
          <span className="shrink-0 text-sm text-muted">{sentAt(item.last_message_at)}</span>
        </div>
        <p className={`truncate text-sm ${isUnread ? "font-semibold" : "text-muted"}`}>{item.last_message}</p>
        <p className="truncate text-xs text-muted">{item.listing_title}</p>
      </div>
      {isUnread && (
        <span role="img" aria-label={`${item.unread} unread`} className="mt-2 size-2.5 shrink-0 rounded-full bg-rausch" />
      )}
    </Link>
  );
}
