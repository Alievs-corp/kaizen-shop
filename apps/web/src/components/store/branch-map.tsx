"use client";

import "leaflet/dist/leaflet.css";

import { Add, Minus } from "iconsax-reactjs";
import type { Map as LeafletMap, Marker } from "leaflet";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { preconnect } from "react-dom";

import type { Branch } from "@/lib/api/types";

const tiles = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const closeZoom = 15;

const pin =
  "grid size-11 place-items-center rounded-full border-2 border-ink bg-mint text-base font-extrabold text-ink shadow-cel-sm transition-transform duration-200 ease-pop group-hover/pin:-translate-y-1 group-data-[selected=true]/pin:-translate-y-1 group-data-[selected=true]/pin:bg-sun";

const zoomButton =
  "grid size-11 cursor-pointer place-items-center rounded-full border-2 border-ink bg-paper transition-transform duration-200 ease-pop hover:-translate-y-0.5 hover:bg-sun";

function prefersStillness() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function BranchMap({
  branches,
  selectedId,
  onSelect,
}: {
  branches: Branch[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const t = useTranslations("branches");
  preconnect("https://tile.openstreetmap.org");
  const canvas = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const select = useRef(onSelect);
  const [status, setStatus] = useState<"waiting" | "ready" | "failed">("waiting");

  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const placed = markers.current;
    let discarded = false;

    async function draw(target: HTMLDivElement) {
      const { default: leaflet } = await import("leaflet");
      if (discarded) return;
      const animated = !prefersStillness();
      const created = leaflet.map(target, {
        zoomControl: false,
        scrollWheelZoom: false,
        zoomAnimation: animated,
        fadeAnimation: animated,
        markerZoomAnimation: animated,
        inertia: animated,
      });
      created.attributionControl.setPrefix(false);
      created.fitBounds(
        leaflet.latLngBounds(branches.map((branch) => [branch.latitude, branch.longitude])),
        { padding: [56, 56], maxZoom: closeZoom, animate: false },
      );
      leaflet.tileLayer(tiles, { attribution, maxZoom: 19 }).addTo(created);
      created.on("focus", () => created.scrollWheelZoom.enable());
      created.on("blur", () => created.scrollWheelZoom.disable());

      branches.forEach((branch, index) => {
        const marker = leaflet
          .marker([branch.latitude, branch.longitude], {
            icon: leaflet.divIcon({
              className: "group/pin",
              html: `<span class="${pin}">${index + 1}</span>`,
              iconSize: [44, 44],
              iconAnchor: [22, 22],
            }),
            riseOnHover: true,
          })
          .addTo(created);
        const element = marker.getElement();
        element?.setAttribute("aria-label", `${index + 1}. ${branch.name}`);
        element?.addEventListener("keydown", (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          event.stopPropagation();
          select.current(branch.id);
        });
        marker.on("click", () => select.current(branch.id));
        placed.set(branch.id, marker);
      });
      map.current = created;
      setStatus("ready");
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        draw(node).catch(() => {
          if (!discarded) setStatus("failed");
        });
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);

    return () => {
      discarded = true;
      observer.disconnect();
      map.current?.remove();
      map.current = null;
      placed.clear();
    };
  }, [branches]);

  useEffect(() => {
    if (status !== "ready") return;
    for (const [id, marker] of markers.current) {
      const chosen = id === selectedId;
      const element = marker.getElement();
      if (element) {
        element.dataset.selected = String(chosen);
        element.setAttribute("aria-pressed", String(chosen));
      }
      marker.setZIndexOffset(chosen ? 1000 : 0);
      if (chosen && map.current) {
        map.current.setView(marker.getLatLng(), Math.max(map.current.getZoom(), closeZoom), {
          animate: !prefersStillness(),
        });
      }
    }
  }, [selectedId, status]);

  return (
    <div className="cel relative isolate h-96 overflow-hidden bg-mist lg:h-136">
      <div
        ref={canvas}
        tabIndex={0}
        role="region"
        aria-label={t("mapLabel")}
        aria-describedby="branch-map-help"
        className="h-full w-full focus-visible:-outline-offset-4"
      />
      {status === "ready" ? (
        <div className="absolute top-3 right-3 z-1000 flex flex-col gap-2">
          <button type="button" className={zoomButton} aria-label={t("zoomIn")} onClick={() => map.current?.zoomIn()}>
            <Add size={22} />
          </button>
          <button type="button" className={zoomButton} aria-label={t("zoomOut")} onClick={() => map.current?.zoomOut()}>
            <Minus size={22} />
          </button>
        </div>
      ) : (
        <p role="status" className="absolute inset-0 grid place-items-center p-6 text-center font-bold text-ink-soft">
          {t(status === "failed" ? "mapFailed" : "mapLoading")}
        </p>
      )}
    </div>
  );
}
