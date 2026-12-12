import { FilterIcon } from "@/components/icons";

export function FilterButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`relative flex h-12 shrink-0 items-center gap-2 rounded-xl border px-4 text-sm font-medium hover:border-ink ${count ? "border-ink ring-1 ring-ink" : "border-line"}`}>
      <FilterIcon width={18} height={18} /> Filters
      {count > 0 && <span className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-ink text-xs text-surface">{count}</span>}
    </button>
  );
}
