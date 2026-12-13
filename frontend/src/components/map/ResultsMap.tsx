"use client";

import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { ListingCard } from "@/components/listing/ListingCard";
import { useMoney } from "@/hooks/useMoney";
import type { StaySearch } from "@/lib/search";
import type { ListingCardData } from "@/lib/types";

export interface Bounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

interface ResultsMapProps {
  listings: ListingCardData[];
  activeId: number | null;
  search: StaySearch;
  followMap: boolean;
  onMove: (bounds: Bounds) => void;
  /** Off inside long pages, where the wheel should scroll the page. */
  wheelZoom?: boolean;
}

function priceIcon(label: string, active: boolean): L.DivIcon {
  const colours = active ? "background:#222;color:#fff;transform:translate(-50%,-50%) scale(1.08)" : "background:#fff;color:#222;transform:translate(-50%,-50%)";
  return L.divIcon({
    className: "",
    iconSize: [0, 0],
    html: `<span style="${colours};display:inline-block;padding:6px 10px;border-radius:99px;font:600 14px var(--font-inter),sans-serif;white-space:nowrap;box-shadow:0 2px 6px rgb(0 0 0/.25)">${label}</span>`,
  });
}

/** Frames the results, unless the map itself is driving the search. */
function FitResults({ listings, enabled }: { listings: ListingCardData[]; enabled: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (!enabled || listings.length === 0) return;
    const bounds = L.latLngBounds(listings.map(({ lat, lng }) => [lat, lng]));
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14, animate: false });
  }, [map, listings, enabled]);
  return null;
}

/** Only drags and zooms by the visitor count, not our own fitBounds. */
function WatchMoves({ onMove }: { onMove: (bounds: Bounds) => void }) {
  const report = () => {
    const bounds = map.getBounds();
    onMove({ north: bounds.getNorth(), south: bounds.getSouth(), east: bounds.getEast(), west: bounds.getWest() });
  };
  const map = useMapEvents({ dragend: report });
  useEffect(() => {
    const container = map.getContainer();
    const onWheel = () => map.once("zoomend", report);
    container.addEventListener("wheel", onWheel, { passive: true });
    return () => container.removeEventListener("wheel", onWheel);
  });
  return null;
}

export default function ResultsMap({ listings, activeId, search, followMap, onMove, wheelZoom = true }: ResultsMapProps) {
  const money = useMoney();
  return (
    <MapContainer center={[20, 78]} zoom={5} className="isolate size-full" zoomControl scrollWheelZoom={wheelZoom}>
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <FitResults listings={listings} enabled={!followMap} />
      {followMap && <WatchMoves onMove={onMove} />}
      {listings.map((listing) => (
        <Marker
          key={listing.id}
          position={[listing.lat, listing.lng]}
          icon={priceIcon(money(listing.price?.total_before_taxes ?? listing.base_price), listing.id === activeId)}
          zIndexOffset={listing.id === activeId ? 1000 : 0}
          title={listing.title}
        >
          <Popup minWidth={260} closeButton={false}><ListingCard listing={listing} search={search} detail="row" /></Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
