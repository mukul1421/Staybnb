/**
 * Supabase proves who someone is; our API then gives them a session cookie.
 * Without these settings the app falls back to demo, email-only sign-in.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { api } from "./api";
import type { User } from "./types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export const supabaseEnabled = Boolean(url && key);

const ALL_PROVIDERS = ["google", "github"] as const;
export type Provider = (typeof ALL_PROVIDERS)[number];

const wanted = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS ?? "google").split(",").map((name) => name.trim());
export const providers: Provider[] = ALL_PROVIDERS.filter((name) => wanted.includes(name));

let client: Promise<SupabaseClient> | null = null;

/** Loaded on first use, so visitors who never log in don't download it. */
export function getSupabase(): Promise<SupabaseClient> {
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(url, key, { auth: { flowType: "pkce" } }),
  );
  return client;
}

/** Swaps the Supabase sign-in for our cookie, then drops it from the browser. */
export async function finishSignIn(): Promise<User> {
  const { auth } = await getSupabase();
  const { data, error } = await auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error("That sign-in link didn't work or has expired. Please try again.");
  const user = await api.post<User>("/auth/supabase", { access_token: data.session.access_token });
  await auth.signOut({ scope: "local" });
  return user;
}

const RETURN_KEY = "staybnb-return-to";

/** Remembers this page while the visitor is away at Google or their inbox. */
export function rememberPage(): void {
  sessionStorage.setItem(RETURN_KEY, window.location.pathname + window.location.search);
}

export function takeRememberedPage(): string {
  const path = sessionStorage.getItem(RETURN_KEY) ?? "/";
  sessionStorage.removeItem(RETURN_KEY);
  // Only ever a path on this site.
  return path.startsWith("/") && !path.startsWith("//") ? path : "/";
}

export const redirectUrl = (path: string): string => `${window.location.origin}${path}`;
