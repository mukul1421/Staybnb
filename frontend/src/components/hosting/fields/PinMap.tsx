"use client";

import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

interface PinMapProps {
  lat: number;
  lng: number;
  onMove: (lat: number, lng: number) => void;
}

const PIN = L.divIcon({
  className: "",
  iconSize: [0, 0],
  html: `<svg width="36" height="44" viewBox="0 0 36 44" style="transform:translate(-50%,-100%)"><path d="M18 43C29 31 34 24 34 17A16 16 0 1 0 2 17c0 7 5 14 16 26Z" fill="#ff385c" stroke="#fff" stroke-width="2"/><circle cx="18" cy="17" r="6" fill="#fff"/></svg>`,
});

function Follow({ lat, lng, onMove }: PinMapProps) {
  const map = useMap();
  useMapEvents({ click: ({ latlng }) => onMove(latlng.lat, latlng.lng) });
  useEffect(() => {
    if (lat || lng) map.setView([lat, lng], Math.max(map.getZoom(), 13));
  }, [map, lat, lng]);
  return null;
}

/** Click the map or drag the pin to mark the exact spot. */
export default function PinMap({ lat, lng, onMove }: PinMapProps) {
  const placed = Boolean(lat || lng);
  return (
    <MapContainer center={placed ? [lat, lng] : [20.6, 78.9]} zoom={placed ? 14 : 4} className="isolate size-full">
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Follow lat={lat} lng={lng} onMove={onMove} />
      {placed && (
        <Marker
          position={[lat, lng]}
          icon={PIN}
          draggable
          title="Drag to adjust"
          eventHandlers={{
            dragend: (event) => {
              const { lat: newLat, lng: newLng } = (event.target as L.Marker).getLatLng();
              onMove(newLat, newLng);
            },
          }}
        />
      )}
    </MapContainer>
  );
}
