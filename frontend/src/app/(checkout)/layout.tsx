import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/layout/Header";

/** Checkout drops the search bar and footer so nothing pulls guests away. */
export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="flex h-20 items-center border-b border-hair px-6 lg:px-12"><Logo /></header>
      <Suspense>{children}</Suspense>
    </>
  );
}
