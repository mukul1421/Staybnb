import { Suspense, type ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";

export default function GuestLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Header and pages read the URL's query string, so they need a boundary. */}
      <Suspense fallback={<div className="h-20 border-b border-hair" />}><Header /></Suspense>
      <div className="min-h-[60vh]"><Suspense>{children}</Suspense></div>
      <Footer />
      <MobileNav />
    </>
  );
}
