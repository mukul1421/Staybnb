import type { ButtonHTMLAttributes } from "react";

const STYLES = {
  primary: "cta text-white hover:brightness-95",
  dark: "bg-ink text-surface hover:opacity-90",
  outline: "border border-ink bg-surface text-ink hover:bg-soft",
  soft: "bg-[#f2f2f2] text-ink hover:bg-hair",
  link: "underline underline-offset-2 hover:text-muted !p-0",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  look?: keyof typeof STYLES;
  loading?: boolean;
}

export function Button({ look = "primary", loading = false, className = "", children, disabled, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading}
      className={`rounded-lg px-6 py-3 font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${STYLES[look]} ${className}`}
      {...props}
    >
      {loading ? <Dots /> : children}
    </button>
  );
}

function Dots() {
  return (
    <span className="inline-flex h-6 items-center gap-1" role="status" aria-label="Loading">
      {[0, 150, 300].map((delay) => (
        <span key={delay} style={{ animationDelay: `${delay}ms` }} className="size-1.5 animate-pulse rounded-full bg-current" />
      ))}
    </span>
  );
}

/** The round white button used on photos, carousels and dialogs. */
export function RoundButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`grid size-8 shrink-0 place-items-center rounded-full transition hover:scale-105 disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-4 ${className}`}
      {...props}
    />
  );
}
