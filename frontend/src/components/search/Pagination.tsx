import { ChevronLeft, ChevronRight } from "@/components/icons";
import { RoundButton } from "@/components/ui/Button";

interface PaginationProps {
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
}

/** First, last and the neighbours of the current page; null marks a gap. */
export function pageList(page: number, pageCount: number): (number | null)[] {
  const wanted = [1, page - 1, page, page + 1, pageCount].filter((n) => n >= 1 && n <= pageCount);
  const pages = [...new Set(wanted)].sort((a, b) => a - b);
  return pages.flatMap((n, index) => (index > 0 && n - pages[index - 1] > 1 ? [null, n] : [n]));
}

export function Pagination({ page, pageCount, onPage }: PaginationProps) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Search results pages" className="flex items-center justify-center gap-2">
      <RoundButton aria-label="Previous page" disabled={page === 1} onClick={() => onPage(page - 1)} className="hover:bg-soft"><ChevronLeft /></RoundButton>
      {pageList(page, pageCount).map((n, index) =>
        n === null ? <span key={`gap-${index}`}>…</span> : (
          <button key={n} type="button" aria-label={`Page ${n}`} aria-current={n === page ? "page" : undefined} onClick={() => onPage(n)}
            className={`size-8 rounded-full text-sm font-semibold ${n === page ? "bg-ink text-surface" : "hover:bg-soft"}`}>{n}</button>
        ),
      )}
      <RoundButton aria-label="Next page" disabled={page === pageCount} onClick={() => onPage(page + 1)} className="hover:bg-soft"><ChevronRight /></RoundButton>
    </nav>
  );
}
