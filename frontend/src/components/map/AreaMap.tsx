"use client";

import { Circle, MapContainer, TileLayer } from "react-leaflet";

/** Shows roughly where a place is; the exact address comes after booking. */
export default function AreaMap({ lat, lng }: { lat: number; lng: number }) {
  return (
    <MapContainer center={[lat, lng]} zoom={14} scrollWheelZoom={false} className="isolate size-full">
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Circle center={[lat, lng]} radius={500} pathOptions={{ color: "#ff385c", weight: 1, fillOpacity: 0.2 }} />
    </MapContainer>
  );
}
