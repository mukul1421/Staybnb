"use client";

import { format, isSameDay, isToday } from "date-fns";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ChevronLeft, SendIcon } from "@/components/icons";
import { StatusChip } from "@/components/trips/status";
import { Avatar, ErrorState, Skeleton } from "@/components/ui/misc";
import { useUser } from "@/hooks/useAuth";
import { useMarkRead, useSendMessage, useThread } from "@/hooks/useMessages";
import { errorMessage } from "@/lib/api";
import { dateRange, firstName, parseUtc } from "@/lib/format";
import type { Message, Thread } from "@/lib/types";
import { useUi } from "@/stores/ui";

export function ThreadView({ id, backHref }: { id: number; backHref: string }) {
  const { data: thread, error, refetch } = useThread(id);
  const { mutate: markRead } = useMarkRead(id);
  const bottom = useRef<HTMLDivElement>(null);
  const newestId = thread?.messages.at(-1)?.id;

  // Runs when the thread opens and whenever a message arrives.
  useEffect(() => {
    if (newestId === undefined) return;
    bottom.current?.scrollIntoView({ block: "nearest" });
    markRead();
  }, [newestId, markRead]);

  if (error && !thread) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (!thread) return <Skeleton className="h-[60vh] rounded-2xl" />;
  return (
    <section aria-label={`Conversation with ${thread.other_name}`} className="flex h-[calc(100dvh-240px)] min-h-96 flex-col overflow-hidden rounded-2xl border border-line">
      <ThreadHeader thread={thread} backHref={backHref} />
      <div className="flex-1 overflow-y-auto px-5 py-6">
        {thread.messages.length === 0 && <p className="text-center text-muted">Say hello to {firstName(thread.other_name)}.</p>}
        <MessageList messages={thread.messages} />
        <div ref={bottom} />
      </div>
      <Composer id={id} name={firstName(thread.other_name)} />
    </section>
  );
}

function ThreadHeader({ thread, backHref }: { thread: Thread; backHref: string }) {
  const { booking } = thread;
  const stay = booking && dateRange(booking.check_in, booking.check_out);
  return (
    <header className="flex items-center gap-3 border-b border-hair p-4">
      <Link href={backHref} aria-label="All messages" className="md:hidden"><ChevronLeft width={18} height={18} /></Link>
      <Avatar name={thread.other_name} src={thread.other_avatar} size={40} />
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">{thread.other_name}</h2>
        <p className="truncate text-sm text-muted">
          <Link href={`/rooms/${thread.listing_id}`} className="hover:underline">{thread.listing_title}</Link>
          {booking && " · "}
          {booking && (thread.role === "guest" ? <Link href={`/trips/${booking.confirmation_code}`} className="underline">{stay}</Link> : stay)}
        </p>
      </div>
      {booking && <StatusChip status={booking.status} />}
    </header>
  );
}

function MessageList({ messages }: { messages: Message[] }) {
  const { user } = useUser();
  return (
    <ol className="space-y-2">
      {messages.map((message, n) => {
        const sent = parseUtc(message.created_at);
        const startsDay = n === 0 || !isSameDay(sent, parseUtc(messages[n - 1].created_at));
        const isMine = message.sender_id === user?.id;
        return (
          <li key={message.id}>
            {startsDay && (
              <p className="py-4 text-center text-xs font-medium text-muted">{isToday(sent) ? "Today" : format(sent, "EEEE, d MMMM")}</p>
            )}
            <div className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
              <p className={`max-w-[80%] rounded-2xl px-4 py-2.5 break-words whitespace-pre-line ${isMine ? "bg-ink text-surface" : "bg-fill"}`}>
                <span className="sr-only">{isMine ? "You: " : "Them: "}</span>{message.body}
              </p>
              <time dateTime={sent.toISOString()} className="mt-1 text-xs text-muted">{format(sent, "h:mm aaa")}</time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Composer({ id, name }: { id: number; name: string }) {
  const [text, setText] = useState("");
  const toast = useUi((state) => state.toast);
  const send = useSendMessage(id);
  const body = text.trim();

  const submit = () => {
    if (!body || send.isPending) return;
    // The text stays in the box until the server has it, so nothing is lost.
    send.mutate(body, { onSuccess: () => setText(""), onError: (error) => toast(errorMessage(error)) });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit();
  };

  return (
    <form onSubmit={onSubmit} className="flex items-end gap-2 border-t border-hair p-4">
      <textarea
        rows={1}
        maxLength={2000}
        aria-label={`Message ${name}`}
        placeholder="Write a message…"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        className="field-sizing-content max-h-36 min-h-12 flex-1 resize-none rounded-3xl border border-edge bg-surface px-5 py-3"
      />
      <button type="submit" aria-label="Send" disabled={!body || send.isPending} className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-surface disabled:opacity-30">
        <SendIcon width={20} height={20} />
      </button>
    </form>
  );
}
