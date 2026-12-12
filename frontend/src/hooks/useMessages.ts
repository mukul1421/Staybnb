import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import type { Conversation, Message, Role, Thread } from "@/lib/types";
import { useUi } from "@/stores/ui";
import { useUser } from "./useAuth";

const MESSAGES = ["messages"];

// Polling stops by itself while the tab is in the background.
const THREAD_MS = 4_000;
const INBOX_MS = 15_000;
const BADGE_MS = 30_000;

export const inboxPath = (role: Role): string => (role === "host" ? "/hosting/messages" : "/messages");

export const useInbox = (role: Role) =>
  useQuery({
    queryKey: [...MESSAGES, "inbox", role],
    queryFn: () => api.get<Conversation[]>("/conversations", { role }),
    refetchInterval: INBOX_MS,
    staleTime: 0,
  });

export const useThread = (id: number) =>
  useQuery({
    queryKey: [...MESSAGES, "thread", id],
    queryFn: () => api.get<Thread>(`/conversations/${id}`),
    refetchInterval: THREAD_MS,
    staleTime: 0,
  });

/** Unread messages for the badges, split by travelling and hosting. */
export function useUnread(role: Role): number {
  const { user } = useUser();
  const { data } = useQuery({
    queryKey: [...MESSAGES, "unread"],
    queryFn: () => api.get<Record<Role, number>>("/conversations/unread"),
    enabled: user !== null,
    refetchInterval: BADGE_MS,
  });
  return user ? (data?.[role] ?? 0) : 0;
}

export function useSendMessage(id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api.post<Message>(`/conversations/${id}/messages`, { body }),
    onSuccess: () => client.invalidateQueries({ queryKey: MESSAGES }),
  });
}

export function useMarkRead(id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`/conversations/${id}/read`),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [...MESSAGES, "inbox"] });
      void client.invalidateQueries({ queryKey: [...MESSAGES, "unread"] });
    },
  });
}

/** Opens the thread behind a reservation, creating it if nobody has written yet. */
export function useOpenBookingThread(code: string, role: Role) {
  const router = useRouter();
  const toast = useUi((state) => state.toast);
  return useMutation({
    mutationFn: () => api.post<{ id: number }>(`/bookings/${code}/conversation`),
    onSuccess: ({ id }) => router.push(`${inboxPath(role)}/${id}`),
    onError: (error) => toast(errorMessage(error)),
  });
}
