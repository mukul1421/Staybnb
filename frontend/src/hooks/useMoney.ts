import { useCallback } from "react";
import { formatMoney } from "@/lib/format";
import { useUi } from "@/stores/ui";

/** Formats minor units in the visitor's chosen display currency. */
export function useMoney(): (minor: number) => string {
  const currency = useUi((state) => state.currency);
  return useCallback((minor: number) => formatMoney(minor, currency), [currency]);
}
