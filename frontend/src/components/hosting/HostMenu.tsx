"use client";

import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import Link from "next/link";
import { CheckIcon, CloseIcon, MedalIcon } from "@/components/icons";
import { Skeleton } from "@/components/ui/misc";
import { HOST } from "@/hooks/useHosting";
import { useMoney } from "@/hooks/useMoney";
import { api } from "@/lib/api";
import type { Earnings, SuperhostProgress } from "@/lib/types";

export function HostMenu() {
  return (
    <>
      <h1 className="mb-8 text-[32px] font-semibold">Menu</h1>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2"><EarningsCard /><SuperhostCard /></div>
      <nav aria-label="More" className="mt-10 flex max-w-sm flex-col divide-y divide-hair [&>a]:py-4 [&>a]:font-medium [&>a]:hover:underline">
        <Link href="/hosting/create">Create a new listing</Link>
        <Link href="/hosting/reviews">Guest reviews</Link>
        <Link href="/account">Edit your profile</Link>
        <Link href="/notifications">Notifications</Link>
        <Link href="/">Switch to travelling</Link>
      </nav>
    </>
  );
}

function EarningsCard() {
  const money = useMoney();
  const { data } = useQuery({ queryKey: [...HOST, "earnings"], queryFn: () => api.get<Earnings>("/host/earnings") });
  if (!data) return <Skeleton className="h-96 rounded-2xl" />;
  return (
    <section className="rounded-2xl border border-line p-6">
      <h2 className="text-muted">Earnings this month</h2>
      <p className="mt-1 text-4xl font-semibold">{money(data.this_month)}</p>
      <p className="mt-1 mb-8 text-sm text-muted">{money(data.upcoming)} still to come from confirmed stays</p>
      <EarningsChart months={data.months} />
      <details className="mt-6 text-sm">
        <summary className="cursor-pointer font-medium underline">View as a table</summary>
        <table className="mt-3 w-full"><thead className="sr-only"><tr><th>Month</th><th>Earnings</th></tr></thead>
          <tbody>{data.months.map(({ month, amount }) => <tr key={month} className="border-t border-hair"><td className="py-2">{monthName(month, "MMMM yyyy")}</td><td className="text-right tabular-nums">{money(amount)}</td></tr>)}</tbody>
        </table>
      </details>
    </section>
  );
}

const monthName = (month: string, pattern: string): string => format(parseISO(`${month}-01`), pattern);

/** One series, so one colour and no legend. The current month is labelled; the rest show on hover. */
function EarningsChart({ months }: { months: Earnings["months"] }) {
  const money = useMoney();
  const peak = Math.max(1, ...months.map(({ amount }) => amount));
  return (
    <div role="group" aria-label="Earnings over the last six months">
      <div className="flex h-44 gap-2 border-b border-line">
        {months.map(({ month, amount }, n) => (
          <button key={month} type="button" aria-label={`${monthName(month, "MMMM yyyy")}: ${money(amount)}`} className="group flex h-full min-w-0 flex-1 cursor-default flex-col items-center justify-end">
            <span className={`mb-1 max-sm:text-[10px] text-xs font-medium whitespace-nowrap tabular-nums ${n === months.length - 1 ? "" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>{money(amount)}</span>
            <span className="w-6 rounded-t bg-rausch transition group-hover:brightness-90" style={{ height: `${(amount / peak) * 85}%` }} />
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2 text-center text-xs text-muted">{months.map(({ month }) => <span key={month} className="flex-1">{monthName(month, "MMM")}</span>)}</div>
    </div>
  );
}

function SuperhostCard() {
  const { data } = useQuery({ queryKey: [...HOST, "superhost"], queryFn: () => api.get<SuperhostProgress>("/host/superhost-progress") });
  if (!data) return <Skeleton className="h-96 rounded-2xl" />;
  const met = data.criteria.filter((item) => item.met).length;
  return (
    <section className="rounded-2xl border border-line p-6">
      <div className="mb-4 flex items-center gap-3"><MedalIcon className="text-rausch" width={32} height={32} /><div><h2 className="text-xl font-semibold">{data.is_superhost ? "You're a Superhost" : "Superhost progress"}</h2><p className="text-sm text-muted">{met} of {data.criteria.length} requirements met over the last year</p></div></div>
      <ul className="divide-y divide-hair">
        {data.criteria.map(({ key, label, target, current, met: done }) => (
          <li key={key} className="flex items-center gap-4 py-4">
            <span role="img" aria-label={done ? "Met" : "Not met"} className={`grid size-7 shrink-0 place-items-center rounded-full ${done ? "bg-success text-surface" : "bg-hair"}`}>{done ? <CheckIcon width={14} height={14} /> : <CloseIcon width={12} height={12} />}</span>
            <div className="flex-1"><h3 className="font-medium">{label}</h3><p className="text-sm text-muted">{target}</p></div>
            <span className="text-right font-semibold">{current}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
