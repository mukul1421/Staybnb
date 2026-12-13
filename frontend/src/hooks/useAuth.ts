import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { api, errorMessage } from "@/lib/api";
import { finishSignIn } from "@/lib/supabase";
import type { User } from "@/lib/types";
import { useUi } from "@/stores/ui";

const ME = ["me"];

export function useUser() {
  const { data, isPending } = useQuery({
    queryKey: ME,
    queryFn: () => api.get<User | null>("/me"),
    staleTime: Infinity,
  });
  return { user: data ?? null, isLoading: isPending };
}

/** Log in, sign up or log out. Everything cached for the old user is refetched. */
export function useSession() {
  const client = useQueryClient();
  const signedIn = async (user: User) => {
    client.setQueryData(ME, user);
    await client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== ME[0] });
  };
  const login = useMutation({
    mutationFn: (email: string) => api.post<User>("/auth/login", { email }),
    onSuccess: signedIn,
  });
  const signup = useMutation({
    mutationFn: (data: { email: string; name: string }) => api.post<User>("/auth/signup", data),
    onSuccess: signedIn,
  });
  const logout = useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: () => {
      client.clear();
      client.setQueryData(ME, null);
    },
  });
  const becomeHost = useMutation({
    mutationFn: () => api.post<User>("/me/become-host"),
    onSuccess: signedIn,
  });
  const { mutateAsync: completeSupabase } = useMutation({ mutationFn: finishSignIn, onSuccess: signedIn });
  return { login, signup, logout, becomeHost, completeSupabase };
}

/** Runs the action now if signed in, otherwise right after logging in. */
export function useAuthGate() {
  const { user } = useUser();
  const openLogin = useUi((state) => state.openLogin);
  return useCallback(
    (action: () => void, title?: string) => {
      if (user) action();
      else openLogin({ title, onSuccess: action });
    },
    [user, openLogin],
  );
}

/** "Get started" for new hosts: log in if needed, become a host, open the wizard. */
export function useStartHosting() {
  const client = useQueryClient();
  const router = useRouter();
  const gate = useAuthGate();
  const { becomeHost } = useSession();
  const toast = useUi((state) => state.toast);
  const begin = async () => {
    // Someone who just logged in may already host; they see their dashboard.
    if (client.getQueryData<User | null>(ME)?.is_host) return;
    try {
      await becomeHost.mutateAsync();
      router.push("/hosting/create");
    } catch (error) {
      toast(errorMessage(error));
    }
  };
  return { start: () => gate(() => void begin(), "Log in or sign up to host"), isStarting: becomeHost.isPending };
}
