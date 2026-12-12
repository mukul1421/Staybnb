"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { useSession } from "@/hooks/useAuth";
import { errorMessage } from "@/lib/api";
import { getSupabase, redirectUrl, rememberPage } from "@/lib/supabase";

type Mode = "login" | "signup" | "forgot";

const ACTIONS: Record<Mode, string> = { login: "Log in", signup: "Sign up", forgot: "Email me a reset link" };
export const MIN_PASSWORD = 8;

/** Email and password through Supabase, which stores and checks the passwords. */
export function PasswordForm({ onDone }: { onDone: () => void }) {
  const { completeSupabase } = useSession();
  const [mode, setMode] = useState<Mode>("login");
  const [form, setForm] = useState({ email: "", password: "", name: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentMessage, setSentMessage] = useState("");

  const switchTo = (next: Mode) => {
    setMode(next);
    setError("");
  };
  const field = (key: keyof typeof form) => ({
    value: form[key],
    required: true,
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value }),
  });

  const run = async () => {
    const { auth } = await getSupabase();
    const { email, password, name } = form;
    if (mode === "forgot") {
      const result = await auth.resetPasswordForEmail(email, { redirectTo: redirectUrl("/auth/reset") });
      if (result.error) throw result.error;
      setSentMessage(`If ${email} has an account, a reset link is on its way.`);
      return;
    }
    if (mode === "signup") {
      rememberPage();
      const result = await auth.signUp({
        email,
        password,
        options: { data: { full_name: name }, emailRedirectTo: redirectUrl("/auth/callback") },
      });
      if (result.error) throw result.error;
      if (!result.data.session) {
        setSentMessage(`We've emailed ${email}. Open the link inside to finish signing up.`);
        return;
      }
    } else {
      const result = await auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
    }
    await completeSupabase();
    onDone();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await run();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  if (sentMessage) return <p role="status" className="py-6 text-center">{sentMessage}</p>;
  return (
    <form onSubmit={submit} className="w-full space-y-4">
      {mode === "signup" && <Field label="Full name" maxLength={80} autoComplete="name" {...field("name")} />}
      <Field label="Email" type="email" autoComplete="email" {...field("email")} />
      {mode !== "forgot" && (
        <Field
          label="Password"
          type="password"
          minLength={mode === "signup" ? MIN_PASSWORD : undefined}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          {...field("password")}
        />
      )}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <Button type="submit" className="w-full" loading={busy}>{ACTIONS[mode]}</Button>
      <div className="flex justify-between text-sm">
        <Button look="link" onClick={() => switchTo(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Create an account" : "Log in instead"}
        </Button>
        {mode === "login" && <Button look="link" onClick={() => switchTo("forgot")}>Forgot password?</Button>}
      </div>
    </form>
  );
}
