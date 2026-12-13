import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const STYLES = {
  primary: "cta text-white",
  dark: "bg-ink text-surface hover:opacity-90",
  soft: "bg-fill text-ink hover:bg-hair",
  link: "underline underline-offset-2 hover:text-muted !p-0",
};

const SHAPE = "rounded-xl px-6 py-3 font-medium transition duration-250 ease-glide active:scale-96";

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
      className={`${SHAPE} disabled:cursor-not-allowed disabled:opacity-40 ${STYLES[look]} ${className}`}
      {...props}
    >
      {loading ? <Dots /> : children}
    </button>
  );
}

/** A link that looks like the dark button. */
export const ButtonLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className={`inline-block ${SHAPE} ${STYLES.dark}`}>{children}</Link>
);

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
      className={`grid size-8 shrink-0 place-items-center rounded-full transition duration-250 ease-glide hover:scale-105 active:scale-95 disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-4 ${className}`}
      {...props}
    />
  );
}
