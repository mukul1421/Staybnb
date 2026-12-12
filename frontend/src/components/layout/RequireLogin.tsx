"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/misc";
import { useUser } from "@/hooks/useAuth";
import { useUi } from "@/stores/ui";

interface RequireLoginProps {
  title: string;
  message: string;
  children: ReactNode;
}

/** The server enforces access too; this just gives visitors a friendly way in. */
export function RequireLogin({ title, message, children }: RequireLoginProps) {
  const { user, isLoading } = useUser();
  const openLogin = useUi((state) => state.openLogin);
  if (isLoading) return <div className="space-y-6"><Skeleton className="h-9 w-48" /><Skeleton className="h-48" /></div>;
  if (user) return children;
  return (
    <div>
      <h1 className="text-[32px] font-semibold">{title}</h1>
      <p className="mt-6 text-xl font-semibold">Log in to continue</p>
      <p className="mt-1 mb-6 text-muted">{message}</p>
      <Button onClick={() => openLogin()}>Log in</Button>
    </div>
  );
}
