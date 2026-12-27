import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import '@maplibre/maplibre-gl-leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';
import { LocateFixed, MapPin, Search, X } from 'lucide-react';
import { useThemeStore } from '../../stores/themeStore';
import { UI_TEST_MODE_ENABLED } from '../../lib/uiTestApi';
import { toast } from '../../stores/toastStore';
import { getMonCabinetVectorStyle, supportsWebGL } from './monCabinetMapStyle';

type GeocodeCandidate = {
  lat: string;
  lon: string;
  display_name: string;
};

interface CabinetMapPickerProps {
  address: string;
  commune: string;
  city: string;
  latitude: string;
  longitude: string;
  onChange: (coords: { latitude: string; longitude: string }) => void;
}

const ABIDJAN_CENTER: [number, number] = [5.345, -4.025];

const locationIcon = L.divIcon({
  className: 'establishment-map-marker-wrapper',
  html: '<span class="establishment-map-marker establishment-map-marker--selected"><span></span></span>',
  iconSize: [36, 36],
  iconAnchor: [18, 30],
});

function MapClickHandler({ onChoose }: { onChoose: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(event) {
      onChoose(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function RecenterMap({ lat, lon }: { lat: number | null; lon: number | null }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lon != null) {
      const currentZoom = typeof map.getZoom === 'function' ? map.getZoom() : 14;
      map.flyTo([lat, lon], Math.max(currentZoom, 14), { duration: 0.45, easeLinearity: 0.25 });
    }
  }, [map, lat, lon]);
  return null;
}

function ThemedVectorBasemap({
  mode,
  onReady,
  onFallback,
}: {
  mode: 'light' | 'dark';
  onReady: () => void;
  onFallback: () => void;
}) {
  const map = useMap();
  const onReadyRef = useRef(onReady);
  const onFallbackRef = useRef(onFallback);
  onReadyRef.current = onReady;
  onFallbackRef.current = onFallback;

  useEffect(() => {
    if (!supportsWebGL() || typeof (L as unknown as { maplibreGL?: unknown }).maplibreGL !== 'function') {
      onFallbackRef.current();
      return;
    }

    let cancelled = false;
    let layer: L.Layer | null = null;

    getMonCabinetVectorStyle(mode)
      .then((style) => {
        if (cancelled) return;
        const maplibreFactory = (L as unknown as {
          maplibreGL: (options: Record<string, unknown>) => L.Layer;
        }).maplibreGL;
        const created = maplibreFactory({
          style,
          attribution: '&copy; OpenFreeMap &copy; OpenStreetMap',
        });
        layer = created;
        created.addTo(map);
        const mlMap = (created as unknown as {
          getMaplibreMap?: () => {
            on: (event: string, cb: () => void) => void;
            loaded?: () => boolean;
          };
        }).getMaplibreMap?.();
        if (mlMap) {
          if (mlMap.loaded?.()) {
            onReadyRef.current();
          } else {
            mlMap.on('load', () => {
              if (!cancelled) onReadyRef.current();
            });
            mlMap.on('error', () => {
              if (!cancelled) onFallbackRef.current();
            });
          }
        } else {
          onReadyRef.current();
        }
      })
      .catch(() => {
        if (!cancelled) onFallbackRef.current();
      });

    return () => {
      cancelled = true;
      if (layer && map.hasLayer(layer)) {
        map.removeLayer(layer);
      }
    };
  }, [map, mode]);

  return null;
}

export const CabinetMapPicker: React.FC<CabinetMapPickerProps> = ({
  address,
  commune,
  city,
  latitude,
  longitude,
  onChange,
}) => {
  const mode = useThemeStore((s) => s.resolved);
  const [vectorFailed, setVectorFailed] = useState(false);
  const [candidates, setCandidates] = useState<GeocodeCandidate[]>([]);
  const [geocoding, setGeocoding] = useState(false);
  const [locating, setLocating] = useState(false);

  const handleVectorReady = useCallback(() => {
    setVectorFailed(false);
  }, []);

  const handleVectorFallback = useCallback(() => {
    setVectorFailed(true);
  }, []);

  const latNum = Number(latitude);
  const lonNum = Number(longitude);
  const hasCoordinates =
    latitude.trim() !== '' &&
    longitude.trim() !== '' &&
    Number.isFinite(latNum) &&
    Number.isFinite(lonNum) &&
    latNum >= -90 &&
    latNum <= 90 &&
    lonNum >= -180 &&
    lonNum <= 180;

  const position = useMemo<[number, number] | null>(
    () => (hasCoordinates ? [latNum, lonNum] : null),
    [hasCoordinates, latNum, lonNum]
  );

  const setPoint = (lat: number, lon: number) => {
    onChange({
      latitude: lat.toFixed(6),
      longitude: lon.toFixed(6),
    });
  };

  const geocodeAddress = async () => {
    const queryParts = [address, commune, city, 'Côte d’Ivoire'].map((p) => p.trim()).filter(Boolean);
    if (queryParts.length <= 1) {
      toast.error('Adresse requise', 'Renseignez au moins l’adresse, la commune ou la ville avant de rechercher.');
      return;
    }

    setGeocoding(true);
    setCandidates([]);
    try {
      if (UI_TEST_MODE_ENABLED) {
        const simulatedLat = 5.3599;
        const simulatedLon = -3.9675;
        setCandidates([
          {
            lat: String(simulatedLat),
            lon: String(simulatedLon),
            display_name: `${queryParts.join(', ')} (simulation)`,
          },
        ]);
        setPoint(simulatedLat, simulatedLon);
        return;
      }

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(queryParts.join(', '))}`,
        { headers: { Accept: 'application/json' } }
      );
      if (!response.ok) throw new Error('Le service de recherche d’adresse est temporairement indisponible.');
      const results = (await response.json()) as GeocodeCandidate[];
      setCandidates(results);
      if (results.length === 0) {
        toast.error('Aucun résultat', 'Placez le repère directement en cliquant sur la carte.');
      } else {
        setPoint(Number(results[0].lat), Number(results[0].lon));
      }
    } catch (err) {
      toast.error('Recherche impossible', err instanceof Error ? err.message : 'Erreur de géocodage.');
    } finally {
      setGeocoding(false);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Géolocalisation indisponible', 'Votre navigateur ne prend pas en charge la géolocalisation.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPoint(coords.latitude, coords.longitude);
        setCandidates([]);
        setLocating(false);
        toast.success('Position ajoutée', 'Vérifiez et ajustez le repère si nécessaire.');
      },
      () => {
        setLocating(false);
        toast.error('Position inaccessible', 'Autorisez la géolocalisation ou cliquez directement sur la carte.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const fallbackTileUrl =
    mode === 'dark'
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
      : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  return (
    <div className="sm:col-span-2 rounded-2xl border border-border bg-muted/20 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="flex items-center gap-1.5 font-label text-label-md text-foreground">
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
            Localisation sur la carte (optionnel)
          </span>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Placez le repère de votre établissement pour faciliter son ajout sur la carte MonCabinet après validation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void geocodeAddress()}
            disabled={geocoding}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            {geocoding ? 'Recherche...' : 'Rechercher l’adresse'}
          </button>
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            {locating ? 'Localisation...' : 'Ma position'}
          </button>
          {hasCoordinates && (
            <button
              type="button"
              onClick={() => {
                onChange({ latitude: '', longitude: '' });
                setCandidates([]);
              }}
              aria-label="Effacer la position"
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Effacer
            </button>
          )}
        </div>
      </div>

      {candidates.length > 1 && (
        <div className="space-y-1.5" aria-label="Propositions d’adresse">
          {candidates.map((candidate) => (
            <button
              type="button"
              key={`${candidate.lat},${candidate.lon}`}
              onClick={() => setPoint(Number(candidate.lat), Number(candidate.lon))}
              className="block w-full rounded-xl border border-border bg-background px-3 py-2 text-left text-xs text-foreground transition-colors hover:border-primary"
            >
              {candidate.display_name}
            </button>
          ))}
        </div>
      )}

      {/* Concentric map shell matching React Bits framing */}
      <div className="moncabinet-map-shell overflow-hidden rounded-2xl border border-border bg-background p-1.5 shadow-sm">
        <div className="relative overflow-hidden rounded-xl">
          <MapContainer
            center={position ?? ABIDJAN_CENTER}
            zoom={position ? 15 : 11}
            scrollWheelZoom={false}
            className={`establishment-map !h-72 ${mode === 'dark' ? 'moncabinet-map--dark' : 'moncabinet-map--voyager'}`}
          >
            {!vectorFailed && (
              <ThemedVectorBasemap
                mode={mode}
                onReady={handleVectorReady}
                onFallback={handleVectorFallback}
              />
            )}
            {vectorFailed && (
              <TileLayer
                key={`picker-fallback-${mode}`}
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url={fallbackTileUrl}
                maxNativeZoom={mode === 'dark' ? 16 : 19}
              />
            )}
            <MapClickHandler onChoose={setPoint} />
            <RecenterMap lat={hasCoordinates ? latNum : null} lon={hasCoordinates ? lonNum : null} />
            {position && (
              <Marker
                position={position}
                icon={locationIcon}
                draggable
                eventHandlers={{
                  dragend(event) {
                    const marker = event.target as L.Marker;
                    const point = marker.getLatLng();
                    setPoint(point.lat, point.lng);
                  },
                }}
              />
            )}
          </MapContainer>

          {/* Floating frosted pill HUD */}
          <div className="pointer-events-none absolute left-3 top-3 z-[500] inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white/85 px-3 py-1 text-[11px] font-medium text-[#17231f] shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#0e1011]/85 dark:text-[#f1f5f3]">
            <span
              className={`h-2 w-2 rounded-full ${
                hasCoordinates
                  ? 'bg-[#1b787b] dark:bg-[#76dcb4]'
                  : 'bg-zinc-400 dark:bg-zinc-500'
              }`}
              aria-hidden="true"
            />
            <span>{hasCoordinates ? 'Repère placé' : 'Cliquez sur la carte'}</span>
          </div>

          {hasCoordinates && (
            <div className="pointer-events-none absolute bottom-3 right-3 z-[500] rounded-full border border-black/[0.06] bg-white/85 px-3 py-1 font-mono text-[11px] font-medium text-[#17231f] shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#0e1011]/85 dark:text-[#f1f5f3]">
              {latNum.toFixed(5)}° N, {lonNum.toFixed(5)}° O
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Faites glisser le repère lumineux pour ajuster l’entrée exacte du bâtiment.
      </p>
    </div>
  );
};
