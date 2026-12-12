"use client";

import type { ReactNode } from "react";
import { StarIcon } from "@/components/icons";
import { firstName, formatRating } from "@/lib/format";
import { useUi } from "@/stores/ui";
import { Photo } from "./Photo";

export function Avatar({ name, src, size = 48 }: { name: string; src: string | null; size?: number }) {
  if (src) {
    return <Photo src={src} alt="" width={size} style={{ width: size, height: size }} className="shrink-0 rounded-full" />;
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className="grid shrink-0 place-items-center rounded-full bg-[#ffe1e7] font-semibold text-[#a01346]"
    >
      {firstName(name).charAt(0).toUpperCase()}
    </span>
  );
}

export function Rating({ value, count }: { value: number | null; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <StarIcon />
      {value === null ? "New" : formatRating(value)}
      {value !== null && count !== undefined && <span className="text-muted">({count})</span>}
    </span>
  );
}

export function Stars({ value, size = 10 }: { value: number; size?: number }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="inline-flex gap-px">
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon key={star} width={size} height={size} className={star <= Math.round(value) ? "" : "text-line"} />
      ))}
    </span>
  );
}

export const Skeleton = ({ className = "" }: { className?: string }) => (
  <div aria-hidden="true" className={`animate-pulse rounded-lg bg-hair ${className}`} />
);

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="max-w-xl py-8">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 mb-6 text-muted">{children}</p>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="py-8">
      <h2 className="text-xl font-semibold">We couldn&apos;t load this</h2>
      <p className="mt-2 mb-6 text-muted">{message}</p>
      <button type="button" onClick={onRetry} className="rounded-lg border border-ink px-6 py-3 font-semibold hover:bg-soft">
        Try again
      </button>
    </div>
  );
}

export function Toasts() {
  const { toasts, dismissToast } = useUi();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-8">
      {toasts.map(({ id, message, action }) => (
        <div key={id} className="pointer-events-auto flex animate-rise items-center gap-4 rounded-full bg-[#222] px-6 py-3 text-sm font-medium text-white shadow-pop">
          {message}
          {action && (
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => {
                action.run();
                dismissToast(id);
              }}
            >
              {action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
