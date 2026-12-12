"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, TrashIcon } from "@/components/icons";
import { Button, RoundButton } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import type { FieldsProps } from "@/hooks/useHosting";
import { api, errorMessage } from "@/lib/api";
import { useUi } from "@/stores/ui";

export const MIN_PHOTOS = 5;
const MAX_PHOTOS = 30;

/** Add by upload or link, drag (or use the arrows) to reorder. First is the cover. */
export function PhotoFields({ values: { photos }, change }: FieldsProps) {
  const toast = useUi((state) => state.toast);
  const picker = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragged, setDragged] = useState<number | null>(null);

  const add = (urls: string[]) => change({ photos: [...new Set([...photos, ...urls])].slice(0, MAX_PHOTOS) });

  const move = (from: number, to: number) => {
    const next = [...photos];
    next.splice(to, 0, ...next.splice(from, 1));
    change({ photos: next });
  };

  const upload = async (files: File[]) => {
    setUploading(true);
    const results = await Promise.allSettled(files.map((file) => {
      const form = new FormData();
      form.append("file", file);
      return api.post<{ url: string }>("/host/uploads", form);
    }));
    setUploading(false);
    add(results.flatMap((result) => (result.status === "fulfilled" ? [result.value.url] : [])));
    const failed = results.find((result) => result.status === "rejected");
    if (failed) toast(errorMessage(failed.reason));
  };

  const addLink = () => {
    if (!/^https?:\/\/\S+$/.test(link.trim())) return toast("Photo links must start with http:// or https://");
    add([link.trim()]);
    setLink("");
  };

  return (
    <div>
      <div className="rounded-xl border-2 border-dashed border-line p-6 text-center"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => { event.preventDefault(); if (event.dataTransfer.files.length) void upload([...event.dataTransfer.files]); }}>
        <p className="mb-4 text-muted">Drop photos here, or add them below. JPG, PNG or WebP, up to 5 MB each.</p>
        <Button look="outline" loading={uploading} onClick={() => picker.current?.click()}>Upload from your device</Button>
        <input ref={picker} type="file" aria-label="Upload photos" multiple accept="image/jpeg,image/png,image/webp" className="hidden"
          onChange={(event) => { void upload([...(event.target.files ?? [])]); event.target.value = ""; }} />
        <form onSubmit={(event) => { event.preventDefault(); addLink(); }} className="mx-auto mt-4 flex max-w-lg gap-2">
          <input aria-label="Photo link" placeholder="https://… paste a photo link" value={link} onChange={(event) => setLink(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#8c8c8c] px-4" />
          <Button look="dark" type="submit">Add</Button>
        </form>
      </div>
      <p className="my-4 text-sm text-muted">{photos.length} added. You need at least {MIN_PHOTOS}. The first photo is your cover.</p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo, n) => (
          <li key={photo} draggable onDragStart={() => setDragged(n)} onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.stopPropagation(); event.preventDefault(); if (dragged !== null) move(dragged, n); setDragged(null); }}
            className={`group relative cursor-grab ${n === 0 ? "col-span-2 row-span-2" : ""}`}>
            <Photo src={photo} alt={`Photo ${n + 1}`} width={n === 0 ? 500 : 250} className="aspect-[3/2] size-full rounded-xl" />
            {n === 0 && <span className="absolute top-3 left-3 rounded-md bg-white px-2 py-1 text-xs font-semibold text-[#222]">Cover photo</span>}
            <div className="absolute right-2 bottom-2 flex gap-1">
              <RoundButton aria-label={`Move photo ${n + 1} earlier`} disabled={n === 0} onClick={() => move(n, n - 1)} className="bg-white text-[#222]"><ChevronLeft /></RoundButton>
              <RoundButton aria-label={`Move photo ${n + 1} later`} disabled={n === photos.length - 1} onClick={() => move(n, n + 1)} className="bg-white text-[#222]"><ChevronRight /></RoundButton>
              <RoundButton aria-label={`Remove photo ${n + 1}`} onClick={() => change({ photos: photos.filter((other) => other !== photo) })} className="bg-white text-[#222]"><TrashIcon /></RoundButton>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
