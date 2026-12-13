import { MinusIcon, PlusIcon } from "@/components/icons";

interface StepperProps {
  label: string;
  hint?: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}

const BUTTON =
  "grid size-8 place-items-center rounded-full border border-edge text-muted transition hover:border-ink hover:text-ink active:scale-90 disabled:cursor-not-allowed disabled:opacity-30";

export function Stepper({ label, hint, value, min = 0, max = 16, onChange }: StepperProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <div className="font-semibold">{label}</div>
        {hint && <div className="text-sm text-muted">{hint}</div>}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className={BUTTON}>
          <MinusIcon width={14} height={14} />
        </button>
        <span className="w-6 text-center tabular-nums" aria-live="polite"><span key={value} className="inline-block animate-pop">{value}</span></span>
        <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className={BUTTON}>
          <PlusIcon width={14} height={14} />
        </button>
      </div>
    </div>
  );
}
