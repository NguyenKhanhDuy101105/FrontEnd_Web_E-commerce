"use client";

import { useEffect, useRef, useState } from "react";
import {
  MapPinIcon,
  MagnifyingGlassIcon,
  ArrowTopRightOnSquareIcon,
} from "@heroicons/react/24/outline";

interface LocationMapPickerProps {
  lat: number;
  lng: number;
  onSelectLocation: (lat: number, lng: number) => void;
}

interface SearchPlaceItem {
  display_name: string;
  lat: string;
  lon: string;
}

declare global {
  interface Window {
    L?: {
      map: (el: HTMLElement, opts?: Record<string, unknown>) => LeafletMap;
      tileLayer: (
        url: string,
        opts?: Record<string, unknown>,
      ) => { addTo: (map: LeafletMap) => void };
      marker: (
        latlng: [number, number],
        opts?: Record<string, unknown>,
      ) => LeafletMarker;
    };
  }
}

interface LeafletMap {
  setView: (latlng: [number, number], zoom?: number) => void;
  on: (
    event: string,
    handler: (e: { latlng: { lat: number; lng: number } }) => void,
  ) => void;
  remove: () => void;
}

interface LeafletMarker {
  addTo: (map: LeafletMap) => LeafletMarker;
  setLatLng: (latlng: [number, number]) => void;
  getLatLng: () => { lat: number; lng: number };
  on: (event: string, handler: () => void) => void;
}

export default function LocationMapPicker({
  lat,
  lng,
  onSelectLocation,
}: LocationMapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markerInstanceRef = useRef<LeafletMarker | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchPlaceItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    if (window.L) {
      setMapReady(true);
      return;
    }

    const existingScript = document.getElementById(
      "leaflet-js",
    ) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener("load", () => setMapReady(true));
      return;
    }

    const script = document.createElement("script");
    script.id = "leaflet-js";
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => setMapReady(true);
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (!mapReady || !window.L || !mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const L = window.L;
    const map = L.map(mapContainerRef.current).setView([lat, lng], 16);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([lat, lng], { draggable: true }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onSelectLocation(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on("click", (e) => {
      const { lat: clickedLat, lng: clickedLng } = e.latlng;
      marker.setLatLng([clickedLat, clickedLng]);
      onSelectLocation(
        Number(clickedLat.toFixed(6)),
        Number(clickedLng.toFixed(6)),
      );
    });

    mapInstanceRef.current = map;
    markerInstanceRef.current = marker;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerInstanceRef.current = null;
    };
  }, [mapReady]);

  useEffect(() => {
    if (mapInstanceRef.current && markerInstanceRef.current) {
      markerInstanceRef.current.setLatLng([lat, lng]);
      mapInstanceRef.current.setView([lat, lng], 16);
    }
  }, [lat, lng]);

  const handleSearchPlace = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=vn&accept-language=vi&limit=5&q=${encodeURIComponent(
          searchQuery.trim(),
        )}`,
      );
      const data: SearchPlaceItem[] = await res.json();
      setSearchResults(Array.isArray(data) ? data : []);
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) return;
    setIsLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        onSelectLocation(nextLat, nextLng);
        setIsLocatingGps(false);
      },
      () => {
        setIsLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const googleMapsExternalUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSearchPlace();
              }
            }}
            placeholder="Tìm địa chỉ, tòa nhà, tên đường..."
            className="w-full pl-3 pr-9 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0d5c3a] text-slate-800"
          />
          <button
            type="button"
            onClick={handleSearchPlace}
            disabled={isSearching}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#0d5c3a] cursor-pointer"
            title="Tìm kiếm"
          >
            <MagnifyingGlassIcon className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentGps}
          disabled={isLocatingGps}
          className="px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0d5c3a] border border-emerald-200 text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
        >
          <MapPinIcon className="w-4 h-4" />
          <span>{isLocatingGps ? "Đang định vị..." : "Vị trí của tôi"}</span>
        </button>
      </div>

      {searchResults.length > 0 && (
        <div className="border border-slate-200 rounded-lg bg-white divide-y divide-slate-100 max-h-36 overflow-y-auto shadow-sm">
          {searchResults.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                onSelectLocation(
                  Number(parseFloat(item.lat).toFixed(6)),
                  Number(parseFloat(item.lon).toFixed(6)),
                );
                setSearchResults([]);
                setSearchQuery(item.display_name);
              }}
              className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-emerald-50 transition-colors cursor-pointer line-clamp-2"
            >
              {item.display_name}
            </button>
          ))}
        </div>
      )}

      <div className="relative w-full h-56 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
        <div ref={mapContainerRef} className="w-full h-full z-10" />
        {!mapReady && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500">
            Đang tải bản đồ...
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          Chạm vào bản đồ hoặc kéo ghim đỏ để chọn đúng vị trí giao hàng (
          <strong className="font-mono text-slate-700">
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </strong>
          )
        </span>
        <a
          href={googleMapsExternalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
        >
          <span>Mở trên Google Maps</span>
          <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
