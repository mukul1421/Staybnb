"use client";

import { useState, type FormEvent } from "react";
import { LogoMark } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useSession } from "@/hooks/useAuth";
import { ApiError, errorMessage } from "@/lib/api";
import { useUi } from "@/stores/ui";

const DEMO_USERS = [
  { label: "Demo guest", email: "guest@staybnb.demo", hint: "Has trips and a wishlist" },
  { label: "Demo host", email: "host@staybnb.demo", hint: "Superhost with requests to answer" },
];

const FIELD = "w-full rounded-xl border border-[#8c8c8c] px-4 py-4 placeholder:text-muted focus:border-ink focus:outline-2 focus:outline-ink";

/** Email only: an unknown address moves on to a name field instead of failing. */
export function LoginModal() {
  const { login: dialog, closeLogin } = useUi();
  const { login, signup } = useSession();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");

  const finish = () => {
    const resume = dialog.onSuccess;
    closeLogin();
    resume?.();
  };

  const signIn = async (address: string) => {
    setError("");
    try {
      await login.mutateAsync(address);
      finish();
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "no_account") setIsNew(true);
      else setError(errorMessage(cause));
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isNew) {
      await signIn(email);
      return;
    }
    setError("");
    try {
      await signup.mutateAsync({ email, name });
      finish();
    } catch (cause) {
      setError(errorMessage(cause));
    }
  };

  return (
    <Modal onClose={closeLogin}>
      <div className="flex flex-col items-center pb-4">
        <LogoMark width={48} height={48} className="text-rausch" />
        <h2 className="mt-3 mb-6 text-center text-2xl font-semibold">{isNew ? "Finish signing up" : dialog.title}</h2>
        <form onSubmit={submit} className="w-full space-y-4">
          <input type="email" required autoFocus autoComplete="email" aria-label="Email" placeholder="Email" value={email} className={FIELD}
            onChange={(event) => { setEmail(event.target.value); setIsNew(false); }} />
          {isNew && (
            <input required autoFocus maxLength={80} autoComplete="name" aria-label="Full name" placeholder="Full name" value={name} className={FIELD}
              onChange={(event) => setName(event.target.value)} />
          )}
          {error && <p role="alert" className="text-sm text-error">{error}</p>}
          <Button type="submit" className="w-full" loading={login.isPending || signup.isPending}>
            {isNew ? "Agree and continue" : "Continue"}
          </Button>
        </form>
        <div className="my-5 flex w-full items-center gap-4 text-sm before:h-px before:flex-1 before:bg-hair after:h-px after:flex-1 after:bg-hair">
          or try a demo account
        </div>
        <div className="grid w-full gap-3 sm:grid-cols-2">
          {DEMO_USERS.map((user) => (
            <button key={user.email} type="button" onClick={() => signIn(user.email)} className="rounded-xl border border-line p-4 text-left hover:border-ink">
              <span className="block font-semibold">{user.label}</span>
              <span className="block text-sm text-muted">{user.hint}</span>
              <span className="mt-1 block text-xs text-muted">{user.email}</span>
            </button>
          ))}
        </div>
        <p className="mt-5 text-center text-xs text-muted">This is a demo with no passwords. Please don&apos;t enter real personal details.</p>
      </div>
    </Modal>
  );
}
