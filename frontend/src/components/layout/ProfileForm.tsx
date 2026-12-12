"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Avatar } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/api";
import type { User } from "@/lib/types";
import { useUi } from "@/stores/ui";

/** Name, photo and introduction. Guests see these on the host's listings. */
export function ProfileForm({ user }: { user: User }) {
  const client = useQueryClient();
  const toast = useUi((state) => state.toast);
  const picker = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [languages, setLanguages] = useState(user.languages.join(", "));

  const saved = {
    onSuccess: async () => {
      toast("Profile saved");
      await client.invalidateQueries();
    },
    onError: (error: Error) => toast(errorMessage(error)),
  };
  const save = useMutation({
    mutationFn: () =>
      api.patch<User>("/me", {
        name,
        bio,
        languages: languages.split(",").map((language) => language.trim()).filter(Boolean),
      }),
    ...saved,
  });
  const changePhoto = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return api.post<User>("/me/avatar", form);
    },
    ...saved,
  });

  return (
    <form onSubmit={(event: FormEvent) => { event.preventDefault(); save.mutate(); }} className="space-y-5">
      <div className="flex items-center gap-5">
        <Avatar name={user.name} src={user.avatar_url} size={80} />
        <Button look="outline" loading={changePhoto.isPending} onClick={() => picker.current?.click()}>Change photo</Button>
        <input
          ref={picker}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) changePhoto.mutate(file);
            event.target.value = ""; // lets the same file be picked again
          }}
        />
      </div>
      <Field label="Name" required maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
      <Field label="Email" value={user.email} readOnly className="text-muted" />
      <label className="block">
        <span className="mb-1 block text-sm font-medium">About you</span>
        <textarea rows={4} maxLength={500} value={bio} onChange={(event) => setBio(event.target.value)} className="w-full rounded-lg border border-edge px-4 py-3" />
      </label>
      <Field label="Languages you speak, separated by commas" value={languages} onChange={(event) => setLanguages(event.target.value)} />
      <Button type="submit" look="dark" loading={save.isPending}>Save</Button>
    </form>
  );
}
