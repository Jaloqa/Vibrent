import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPinOff, RefreshCw } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Venue } from "../data/types";
import { plotLatLng, toXY, type MapPoint } from "../features/location/coords";
import { useStore } from "../store";
import { Button, cx } from "./ui";

interface Props {
  me?: MapPoint | null;
  venue?: Venue | null;
  activity?: string;
  showRoute?: boolean;
  mini?: boolean;
  className?: string;
  label?: string;
  /** Points that set the first frame. Later pin moves do not jump the map. */
  frame?: MapPoint[];
  onPick?: (p: MapPoint) => void;
}

const pointKey = (point: MapPoint) =>
  point.lat != null && point.lng != null ? `${point.lat},${point.lng}` : `${point.x},${point.y}`;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) =>
    char === "&" ? "&amp;" : char === "<" ? "&lt;" : char === ">" ? "&gt;" : char === '"' ? "&quot;" : "&#39;",
  );
}

export function MapView({ me, venue, showRoute, mini, className, label, frame, onPick }: Props) {
  const { state, dispatch } = useStore();
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layers = useRef<L.LayerGroup | null>(null);
  const pick = useRef(onPick);
  const fitted = useRef("");
  pick.current = onPick;
  const blocked = state.mapError && !mini;

  useEffect(() => {
    const el = host.current;
    if (!el || blocked) return;
    const map = L.map(el, {
      zoomControl: !mini,
      attributionControl: !mini,
      dragging: !mini,
      scrollWheelZoom: !mini,
      doubleClickZoom: !mini,
      boxZoom: !mini,
      keyboard: !mini,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    layers.current = L.layerGroup().addTo(map);
    map.on("click", (event) => {
      const choose = pick.current;
      if (!choose) return;
      const { lat, lng } = event.latlng;
      const projected = toXY({ lat, lng });
      choose({ x: Math.round(projected.x), y: Math.round(projected.y), lat, lng });
    });
    mapRef.current = map;
    const fit = () => map.invalidateSize();
    requestAnimationFrame(fit);
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layers.current = null;
      fitted.current = "";
    };
  }, [mini, blocked]);

  const meKey = me ? pointKey(me) : "";
  const venueKey = venue ? `${pointKey(venue)}:${venue.name}` : "";
  const frameKey = frame?.map(pointKey).join("|") ?? "";

  useEffect(() => {
    const map = mapRef.current;
    const group = layers.current;
    if (!map || !group) return;
    group.clearLayers();
    const here = me ? plotLatLng(me) : null;
    const there = venue ? plotLatLng(venue) : null;
    if (here) {
      L.circleMarker(here, {
        radius: mini ? 6 : 9,
        color: "#ffffff",
        weight: 3,
        fillColor: "#2563eb",
        fillOpacity: 1,
      })
        .bindTooltip("Ty", { permanent: !mini, direction: "top", offset: [0, -8] })
        .addTo(group);
    }
    if (there && venue) {
      const pin = L.divIcon({
        className: "",
        html: `<div style="display:inline-flex;align-items:center;gap:6px;max-width:11rem;padding:${mini ? "4px" : "4px 10px 4px 4px"};border-radius:999px;background:#121218;color:#fff;font:800 12px Manrope,sans-serif;box-shadow:0 8px 20px rgb(18 18 24 / 0.28)"><span style="width:1.25rem;height:1.25rem;border-radius:999px;background:#d23e17;flex:none"></span>${mini ? "" : `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(venue.name)}</span>`}</div>`,
        iconSize: mini ? [28, 28] : [160, 32],
        iconAnchor: mini ? [14, 28] : [80, 32],
      });
      L.marker(there, { icon: pin }).addTo(group);
    }
    if (showRoute && here && there) {
      L.polyline([here, there], { color: "#d23e17", weight: mini ? 3 : 4, dashArray: "8 6" }).addTo(
        group,
      );
    }

    const anchors = (frame?.length ? frame : [me, venue].filter((point): point is MapPoint => !!point)).map(
      plotLatLng,
    );
    const fitKey = `${frameKey}|${frameKey ? "" : `${meKey}|${venueKey}`}`;
    if (!anchors.length || fitted.current === fitKey) return;
    fitted.current = fitKey;
    if (anchors.length === 1) map.setView(anchors[0], mini ? 14 : 15);
    else map.fitBounds(L.latLngBounds(anchors), { padding: [36, 36], maxZoom: 16 });
  }, [meKey, venueKey, frameKey, showRoute, mini, me, venue, frame]);

  if (blocked) {
    return (
      <div
        className={cx(
          "flex flex-col items-center justify-center gap-3 bg-paper-2 p-6 text-center",
          className,
        )}
        role="alert"
      >
        <MapPinOff className="size-10 text-ink-500" aria-hidden />
        <p className="text-base font-bold">Nie udało się pobrać mapy</p>
        <p className="max-w-xs text-sm text-ink-600">
          Sprawdź połączenie. Adres i ETA nadal znajdziesz w panelu poniżej.
        </p>
        <Button
          size="sm"
          variant="secondary"
          icon={<RefreshCw className="size-4" />}
          onClick={() => dispatch({ type: "set_map_error", value: false })}
        >
          Spróbuj ponownie
        </Button>
      </div>
    );
  }

  return (
    <div className={cx("relative isolate overflow-hidden bg-[#e7e4dc]", className)}>
      <div
        ref={host}
        className="size-full"
        role="img"
        aria-label={
          label ??
          `Mapa${venue ? `: ${venue.name}, ${venue.address}` : ""}${me ? ". Zaznaczona Twoja pozycja" : ""}${showRoute && me && venue ? " i linia do miejsca" : ""}.${onPick ? " Kliknij, aby wskazać miejsce." : ""}`
        }
      />
    </div>
  );
}
