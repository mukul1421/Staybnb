"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface PopoverProps {
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

/**
 * A floating panel inside a `relative` parent. Closes on Esc or on a press
 * outside that parent, so the trigger can still toggle it.
 */
export function Popover({ onClose, children, className = "" }: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const area = ref.current?.parentElement;
      if (area && !area.contains(event.target as Node)) close.current();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div ref={ref} className={`absolute z-40 origin-top animate-pop rounded-3xl bg-surface shadow-pop ${className}`}>
      {children}
    </div>
  );
}
