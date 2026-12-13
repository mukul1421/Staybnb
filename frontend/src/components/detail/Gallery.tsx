"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, GridIcon } from "@/components/icons";
import { PhotoCarousel } from "@/components/listing/ListingCard";
import { RoundButton } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Photo } from "@/components/ui/Photo";

export function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div id="photos">
      <div className="relative -mx-6 aspect-[4/3] md:hidden"><PhotoCarousel photos={photos} alt={title} width={600} /></div>
      <div className="relative hidden aspect-[2.1] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-xl md:grid">
        {photos.slice(0, 5).map((photo, n) => (
          <button key={photo} type="button" aria-label={`Open photo ${n + 1}`} onClick={() => setOpen(true)} className={`min-h-0 bg-hair ${n === 0 ? "col-span-2 row-span-2" : ""}`}>
            <Photo src={photo} alt="" width={n === 0 ? 700 : 350} loading="eager" className="size-full transition duration-300 hover:brightness-90" />
          </button>
        ))}
        <button type="button" onClick={() => setOpen(true)} className="absolute right-6 bottom-6 flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-[#222] shadow-pill hover:brightness-95">
          <GridIcon width={16} height={16} /> Show all photos
        </button>
      </div>
      {open && <PhotoTour photos={photos} title={title} onClose={() => setOpen(false)} />}
    </div>
  );
}

/** All photos in a grid; picking one opens it large, with arrow-key support. */
function PhotoTour({ photos, title, onClose }: { photos: string[]; title: string; onClose: () => void }) {
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (step) setIndex((now) => (now === null ? now : Math.min(photos.length - 1, Math.max(0, now + step))));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [photos.length]);

  if (index === null) {
    return (
      <Modal full title="Photo tour" onClose={onClose}>
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-2">
          {photos.map((photo, n) => (
            <button key={photo} type="button" aria-label={`Open photo ${n + 1}`} onClick={() => setIndex(n)} className={n % 3 === 0 ? "col-span-2" : ""}>
              <Photo src={photo} alt="" width={n % 3 === 0 ? 900 : 450} className="aspect-[3/2] w-full rounded-lg hover:brightness-90" />
            </button>
          ))}
        </div>
      </Modal>
    );
  }
  return (
    <Modal full title={`${index + 1} / ${photos.length}`} onClose={() => setIndex(null)}>
      <div className="flex h-full items-center justify-center gap-6">
        <RoundButton aria-label="Previous photo" disabled={index === 0} onClick={() => setIndex(index - 1)} className="size-12! border border-line"><ChevronLeft /></RoundButton>
        <Photo key={photos[index]} src={photos[index]} alt={`${title}, photo ${index + 1}`} width={1100} className="max-h-full max-w-[78%] animate-fade rounded-lg object-contain!" />
        <RoundButton aria-label="Next photo" disabled={index === photos.length - 1} onClick={() => setIndex(index + 1)} className="size-12! border border-line"><ChevronRight /></RoundButton>
      </div>
    </Modal>
  );
}
