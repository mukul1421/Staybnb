import type { InputHTMLAttributes } from "react";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function Field({ label, error, className = "", ...props }: FieldProps) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border px-4 py-3 ${error ? "border-error bg-[#fff8f6]" : "border-[#8c8c8c]"}`}
        {...props}
      />
      {error && <span role="alert" className="mt-1 block text-sm text-error">{error}</span>}
    </label>
  );
}
