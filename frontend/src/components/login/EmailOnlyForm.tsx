"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { useSession } from "@/hooks/useAuth";
import { ApiError, errorMessage } from "@/lib/api";

/** Used when Supabase isn't set up. A new address moves on to a name field. */
export function EmailOnlyForm({ onDone }: { onDone: () => void }) {
  const { login, signup } = useSession();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      if (isNew) await signup.mutateAsync({ email, name });
      else await login.mutateAsync(email);
      onDone();
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "no_account") setIsNew(true);
      else setError(errorMessage(cause));
    }
  };

  return (
    <form onSubmit={submit} className="w-full space-y-4">
      <Field label="Email" type="email" required autoFocus autoComplete="email" value={email}
        onChange={(event) => { setEmail(event.target.value); setIsNew(false); }} />
      {isNew && (
        <Field label="Full name" required autoFocus maxLength={80} autoComplete="name" value={name}
          onChange={(event) => setName(event.target.value)} />
      )}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <Button type="submit" className="w-full" loading={login.isPending || signup.isPending}>
        {isNew ? "Agree and continue" : "Continue"}
      </Button>
      <p className="text-center text-xs text-muted">
        This copy runs without passwords. Please don&apos;t enter real personal details.
      </p>
    </form>
  );
}
