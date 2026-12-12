import { useState, type ReactNode } from "react";

interface ChoiceProps {
  selected: boolean;
  onSelect: () => void;
  title: string;
  text?: string;
  icon?: ReactNode;
}

/** A card that acts as a toggle: property types, amenities, booking modes. */
export function Choice({ selected, onSelect, title, text, icon }: ChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`rounded-xl border p-4 text-left transition hover:border-ink ${selected ? "border-ink bg-soft ring-1 ring-ink" : "border-line"}`}
    >
      {icon && <span className="mb-2 block">{icon}</span>}
      <span className="block font-semibold">{title}</span>
      {text && <span className="mt-1 block text-sm text-muted">{text}</span>}
    </button>
  );
}

interface ToggleProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ label, hint, checked, onChange }: ToggleProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-6 py-4">
      <span><span className="block font-semibold">{label}</span>{hint && <span className="text-sm text-muted">{hint}</span>}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className="relative h-8 w-12 shrink-0 rounded-full bg-[#b0b0b0] transition peer-checked:bg-ink peer-focus-visible:outline-2 after:absolute after:top-0.5 after:left-0.5 after:size-7 after:rounded-full after:bg-surface after:transition peer-checked:after:translate-x-4" />
    </label>
  );
}

interface NumberFieldProps {
  label: string;
  hint?: string;
  prefix?: string;
  suffix?: string;
  value: number;
  max?: number;
  onChange: (value: number) => void;
}

/** A whole-number input that can be emptied while typing. */
export function NumberField({ label, hint, prefix, suffix, value, max = 1_000_000, onChange }: NumberFieldProps) {
  const [text, setText] = useState(String(value));
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <span className="flex items-center gap-1 rounded-lg border border-[#8c8c8c] px-4 focus-within:outline-2">
        {prefix}
        <input
          inputMode="numeric"
          value={text}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "");
            const amount = Math.min(max, Number(digits));
            setText(digits && String(amount));
            onChange(amount);
          }}
          className="w-full bg-transparent py-3 outline-none"
        />
        {suffix}
      </span>
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

/** The host types rupees; the API stores paise. */
export function MoneyField({ value, onChange, ...props }: Omit<NumberFieldProps, "prefix" | "suffix" | "max">) {
  return <NumberField {...props} prefix="₹" value={Math.round(value / 100)} onChange={(rupees) => onChange(rupees * 100)} />;
}

interface SelectFieldProps {
  label: string;
  value: string | number;
  options: [string | number, string][];
  onChange: (value: string) => void;
}

export function SelectField({ label, value, options, onChange }: SelectFieldProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-lg border border-[#8c8c8c] bg-surface px-4 py-3">
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </label>
  );
}
