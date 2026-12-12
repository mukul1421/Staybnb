"use client";

import type { ReactNode } from "react";
import { LogoMark } from "@/components/icons";
import { Modal } from "@/components/ui/Modal";
import { useSession } from "@/hooks/useAuth";
import { errorMessage } from "@/lib/api";
import { providers, supabaseEnabled } from "@/lib/supabase";
import { useUi } from "@/stores/ui";
import { EmailOnlyForm } from "./EmailOnlyForm";
import { PasswordForm } from "./PasswordForm";
import { SocialButtons } from "./SocialButtons";

const DEMO_USERS = [
  { label: "Demo guest", email: "guest@staybnb.demo", hint: "Has trips, messages and a wishlist" },
  { label: "Demo host", email: "host@staybnb.demo", hint: "Superhost with requests to answer" },
];

const Divider = ({ children }: { children: ReactNode }) => (
  <div className="my-5 flex w-full items-center gap-4 text-sm before:h-px before:flex-1 before:bg-hair after:h-px after:flex-1 after:bg-hair">
    {children}
  </div>
);

export function LoginModal() {
  const { login: dialog, closeLogin, toast } = useUi();
  const { login } = useSession();

  /** Carries on with whatever the visitor was doing, such as booking. */
  const finish = () => {
    const resume = dialog.onSuccess;
    closeLogin();
    resume?.();
  };

  return (
    <Modal onClose={closeLogin}>
      <div className="flex flex-col items-center pb-4">
        <LogoMark width={48} height={48} className="text-rausch" />
        <h2 className="mt-3 mb-6 text-center text-2xl font-semibold">{dialog.title}</h2>
        {supabaseEnabled ? (
          <>
            <PasswordForm onDone={finish} />
            {providers.length > 0 && <><Divider>or</Divider><SocialButtons /></>}
          </>
        ) : (
          <EmailOnlyForm onDone={finish} />
        )}
        <Divider>or try a demo account</Divider>
        <div className="grid w-full gap-3 sm:grid-cols-2">
          {DEMO_USERS.map((user) => (
            <button
              key={user.email}
              type="button"
              disabled={login.isPending}
              onClick={() => login.mutate(user.email, { onSuccess: finish, onError: (error) => toast(errorMessage(error)) })}
              className="rounded-xl border border-line p-4 text-left hover:border-ink"
            >
              <span className="block font-semibold">{user.label}</span>
              <span className="block text-sm text-muted">{user.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
