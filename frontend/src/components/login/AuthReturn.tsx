"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { LogoMark } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { useSession } from "@/hooks/useAuth";
import { errorMessage } from "@/lib/api";
import { getSupabase, supabaseEnabled, takeRememberedPage } from "@/lib/supabase";
import { MIN_PASSWORD } from "./PasswordForm";

const NOT_SET_UP = "Social sign-in isn't set up on this site.";

/** Where Google, GitHub and confirmation emails send people back to. */
export function AuthCallback() {
  const router = useRouter();
  const refused = useSearchParams().get("error_description");
  const { completeSupabase } = useSession();
  const [failure, setFailure] = useState("");
  const started = useRef(false); // the code in the link only works once

  useEffect(() => {
    if (started.current || refused || !supabaseEnabled) return;
    started.current = true;
    completeSupabase().then(
      () => router.replace(takeRememberedPage()),
      (error: unknown) => setFailure(errorMessage(error)),
    );
  }, [completeSupabase, refused, router]);

  const problem = refused ?? (supabaseEnabled ? failure : NOT_SET_UP);
  return (
    <Shell title={problem ? "We couldn't log you in" : "Logging you in…"}>
      {problem && (
        <>
          <p role="alert" className="mb-6 text-muted">{problem}</p>
          <Link href="/" className="font-semibold underline">Back to the homepage</Link>
        </>
      )}
    </Shell>
  );
}

/** Opened from the password reset email. */
export function ResetPassword() {
  const router = useRouter();
  const { completeSupabase } = useSession();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { auth } = await getSupabase();
      const result = await auth.updateUser({ password });
      if (result.error) throw result.error;
      await completeSupabase();
      router.replace("/");
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  };

  if (!supabaseEnabled) return <Shell title="Reset your password"><p className="text-muted">{NOT_SET_UP}</p></Shell>;
  return (
    <Shell title="Choose a new password">
      <form onSubmit={submit} className="w-full space-y-4 text-left">
        <Field label={`New password (at least ${MIN_PASSWORD} characters)`} type="password" required autoFocus
          minLength={MIN_PASSWORD} autoComplete="new-password" value={password} error={error}
          onChange={(event) => setPassword(event.target.value)} />
        <Button type="submit" className="w-full" loading={busy}>Save and log in</Button>
      </form>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
      <LogoMark width={56} height={56} className="text-rausch" />
      <h1 className="mt-6 mb-4 text-2xl font-semibold">{title}</h1>
      {children}
    </main>
  );
}
