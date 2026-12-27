import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '../ui/shadcn/badge';
import { useQuery } from '@tanstack/react-query';
import { Circle, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import '@maplibre/maplibre-gl-leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Building2,
  ExternalLink,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { useThemeStore } from '../../stores/themeStore';
import type { PublicEstablishmentMapEntry } from '../../types/api';
import { getMonCabinetVectorStyle, supportsWebGL } from './monCabinetMapStyle';
import 'leaflet/dist/leaflet.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.Default.css';

const ABIDJAN_CENTER: [number, number] = [5.345, -4.025];

/** Emprise géographique officielle de la Côte d'Ivoire (Sud-Ouest -> Nord-Est). */
const CI_BOUNDS: [[number, number], [number, number]] = [
  [4.15, -8.75],
  [10.85, -2.35],
];

type MapThemeId = 'auto' | 'vector' | 'voyager' | 'dark';

const RASTER_FALLBACKS: Record<
  'light' | 'dark',
  {
    url: string;
    overlayUrl?: string;
    maxNativeZoom: number;
    className: string;
    attribution: string;
  }
> = {
  light: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    maxNativeZoom: 19,
    className: 'moncabinet-map--voyager',
    attribution: '&copy; OpenStreetMap contributors · Côte d’Ivoire',
  },
  dark: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    overlayUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    maxNativeZoom: 16,
    className: 'moncabinet-map--dark',
    attribution: '&copy; Esri &copy; OpenStreetMap · Mode Sombre',
  },
};

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function isWithinIvoryCoast(lat: number, lng: number): boolean {
  return lat >= CI_BOUNDS[0][0] && lat <= CI_BOUNDS[1][0] && lng >= CI_BOUNDS[0][1] && lng <= CI_BOUNDS[1][1];
}

function categoryPinClass(categorie: string): string {
  const n = normalize(categorie);
  if (n.includes('labo')) return 'establishment-map-marker--labo';
  if (n.includes('cabinet')) return 'establishment-map-marker--cabinet';
  if (n.includes('centre')) return 'establishment-map-marker--centre';
  return '';
}

const iconFor = (selected: boolean, categorie: string) =>
  L.divIcon({
    className: 'establishment-map-marker-wrapper',
    html: `<span class="establishment-map-marker ${categoryPinClass(categorie)}${
      selected ? ' establishment-map-marker--selected' : ''
    }"><span></span></span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 30],
    popupAnchor: [0, -28],
  });

function haversineKm(from: [number, number], to: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to[0] - from[0]);
  const dLon = toRad(to[1] - from[1]);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from[0])) * Math.cos(toRad(to[0])) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function MonCabinetVectorLayer({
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
    let glLayer: L.Layer | null = null;

    void getMonCabinetVectorStyle(mode)
      .then((style) => {
        if (cancelled) return;
        const created = L.maplibreGL({
          style,
          interactive: false,
          attributionControl: false,
        });
        glLayer = created;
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
      if (glLayer && map.hasLayer(glLayer)) {
        map.removeLayer(glLayer);
      }
    };
  }, [map, mode]);

  return null;
}

function MapViewport({
  establishments,
  selected,
  visitor,
  hubFocus,
}: {
  establishments: PublicEstablishmentMapEntry[];
  selected: PublicEstablishmentMapEntry | null;
  visitor: [number, number] | null;
  hubFocus: { center: [number, number]; zoom: number } | null;
}) {
  const map = useMap();
  const hasFittedRef = useRef(false);

  useEffect(() => {
    if (selected) {
      const currentZoom = typeof map.getZoom === 'function' ? map.getZoom() : 14;
      map.flyTo([selected.latitude, selected.longitude], Math.max(currentZoom, 14), {
        duration: 0.45,
        easeLinearity: 0.25,
      });
      return;
    }
    if (visitor) {
      map.flyTo(visitor, 14, { duration: 0.45, easeLinearity: 0.25 });
      return;
    }
    if (hubFocus) {
      map.flyTo(hubFocus.center, hubFocus.zoom, { duration: 0.45, easeLinearity: 0.25 });
      return;
    }
    if (hasFittedRef.current) return;
    if (establishments.length === 1) {
      hasFittedRef.current = true;
      map.setView([establishments[0].latitude, establishments[0].longitude], 13);
      return;
    }
    if (establishments.length > 1) {
      hasFittedRef.current = true;
      map.fitBounds(
        establishments.map((entry) => [entry.latitude, entry.longitude] as [number, number]),
        { padding: [60, 60], maxZoom: 13, animate: false }
      );
      return;
    }
    map.setView(ABIDJAN_CENTER, 12);
  }, [establishments, hubFocus, map, selected, visitor]);

  return visitor ? (
    <Circle center={visitor} radius={300} pathOptions={{ color: '#1B787B', fillColor: '#1B787B', fillOpacity: 0.14 }} />
  ) : null;
}

function CustomZoomControls({
  onLocate,
  locating,
  onResetAbidjan,
}: {
  onLocate: () => void;
  locating: boolean;
  onResetAbidjan: () => void;
}) {
  const map = useMap() as ReturnType<typeof useMap> & {
    zoomIn?: () => void;
    zoomOut?: () => void;
  };

  return (
    <div className="absolute right-3 top-3 z-[1000] flex flex-col gap-2">
      <button
        type="button"
        onClick={onLocate}
        disabled={locating}
        title="Me localiser en Côte d'Ivoire"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/[0.06] bg-white/85 text-[#1B787B] shadow-md backdrop-blur-md transition hover:bg-white disabled:opacity-60 dark:border-white/10 dark:bg-[#0e1011]/85 dark:text-[#76dcb4] dark:hover:bg-[#171c1b]"
      >
        <LocateFixed className="h-4 w-4" />
        <span className="sr-only">{locating ? 'Localisation en cours' : 'Me localiser'}</span>
      </button>
      <button
        type="button"
        onClick={onResetAbidjan}
        title="Recentrer sur Abidjan"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/[0.06] bg-white/85 text-[#1B787B] shadow-md backdrop-blur-md transition hover:bg-white dark:border-white/10 dark:bg-[#0e1011]/85 dark:text-[#76dcb4] dark:hover:bg-[#171c1b]"
      >
        <MapPin className="h-4 w-4" />
        <span className="sr-only">Vue générale d’Abidjan</span>
      </button>
      <div className="flex flex-col overflow-hidden rounded-xl border border-black/[0.06] bg-white/85 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-[#0e1011]/85">
        <button
          type="button"
          onClick={() => map.zoomIn?.()}
          aria-label="Zoomer"
          className="flex h-9 w-10 items-center justify-center text-[#17231f] transition hover:bg-[#1B787B]/10 dark:text-[#f1f5f3] dark:hover:bg-[#76dcb4]/10"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => map.zoomOut?.()}
          aria-label="Dézoomer"
          className="flex h-9 w-10 items-center justify-center border-t border-black/[0.06] text-[#17231f] transition hover:bg-[#1B787B]/10 dark:border-white/10 dark:text-[#f1f5f3] dark:hover:bg-[#76dcb4]/10"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function EstablishmentMapExplorer() {
  const resolvedAppTheme = useThemeStore((s) => s.resolved);
  const [mapTheme] = useState<MapThemeId>('auto');
  const [vectorFailed, setVectorFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [visitor, setVisitor] = useState<[number, number] | null>(null);
  const [hubFocus, setHubFocus] = useState<{ center: [number, number]; zoom: number } | null>(null);
  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(false);

  const handleVectorReady = useCallback(() => {
    setVectorFailed(false);
  }, []);

  const handleVectorFallback = useCallback(() => {
    setVectorFailed(true);
  }, []);

  const vectorMode: 'light' | 'dark' =
    mapTheme === 'dark' || (mapTheme === 'auto' && resolvedAppTheme === 'dark') ? 'dark' : 'light';

  const useVectorBasemap = !vectorFailed && mapTheme !== 'voyager';
  const rasterFallback = vectorMode === 'dark' ? RASTER_FALLBACKS.dark : RASTER_FALLBACKS.light;

  const { data: rawEstablishments = [] } = useQuery({
    queryKey: ['public-establishments-map'],
    queryFn: () => apiFetch<PublicEstablishmentMapEntry[]>('/api/public/establishments/map'),
  });

  const establishments = useMemo(
    () => rawEstablishments.filter((e) => isWithinIvoryCoast(e.latitude, e.longitude)),
    [rawEstablishments]
  );

  const filtered = useMemo(() => {
    if (visitor) {
      return [...establishments].sort(
        (a, b) =>
          haversineKm(visitor, [a.latitude, a.longitude]) - haversineKm(visitor, [b.latitude, b.longitude])
      );
    }
    return establishments;
  }, [establishments, visitor]);

  const selected = filtered.find((entry) => entry.id === selectedId) ?? null;

  const locateVisitor = () => {
    if (!navigator.geolocation) {
      setLocationError('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!isWithinIvoryCoast(coords.latitude, coords.longitude)) {
          setLocationError('Votre position détectée est hors Côte d’Ivoire : recentrage maintenu sur Abidjan.');
          setVisitor(null);
          setHubFocus({ center: ABIDJAN_CENTER, zoom: 12 });
          setLocating(false);
          return;
        }
        setVisitor([coords.latitude, coords.longitude]);
        setSelectedId(null);
        setHubFocus(null);
        setLocating(false);
      },
      () => {
        setLocationError('Votre position n’a pas pu être déterminée. Vérifiez les autorisations du navigateur.');
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  };

  return (
    <section id="etablissements-partenaires" className="bg-[#f6f9fb] py-16 dark:bg-dark-surface sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="success">
            <ShieldCheck data-icon="inline-start" />
            Réseau agréé · Côte d&apos;Ivoire uniquement
          </Badge>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-[#10264a] dark:text-white sm:text-4xl">
            Établissements déjà inscrits
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#5b6b80] dark:text-dark-on-surface-variant sm:text-base">
            Découvrez les établissements partenaires déjà inscrits sur MonCabinet.
          </p>
        </div>

        <div className="mt-9">
          <div className="moncabinet-map-shell relative overflow-hidden rounded-2xl border border-light-outline-variant bg-white p-1.5 shadow-sm dark:border-dark-outline-variant dark:bg-[#111113]">
            <div className="relative overflow-hidden rounded-xl">
              {/* Floating frosted pill HUD */}
              <div className="pointer-events-none absolute left-3 top-3 z-[900] inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white/85 px-3 py-1.5 text-[11px] font-medium text-[#17231f] shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#0e1011]/85 dark:text-[#f1f5f3]">
                <span className="h-2 w-2 rounded-full bg-[#1B787B] dark:bg-[#76dcb4]" aria-hidden="true" />
                <span>
                  {filtered.length} établissement{filtered.length > 1 ? 's' : ''}
                </span>
              </div>

              <MapContainer
                center={ABIDJAN_CENTER}
                zoom={12}
                minZoom={6}
                maxZoom={18}
                maxBounds={CI_BOUNDS}
                maxBoundsViscosity={1.0}
                zoomControl={false}
                attributionControl={false}
                scrollWheelZoom
                className={`establishment-map ${!useVectorBasemap ? rasterFallback.className : ''}`}
              >
              {useVectorBasemap && (
                <MonCabinetVectorLayer
                  mode={vectorMode}
                  onReady={handleVectorReady}
                  onFallback={handleVectorFallback}
                />
              )}

              {/* Couche raster uniquement si le moteur vectoriel est indisponible */}
              {(!useVectorBasemap || vectorFailed) && (
                <>
                  <TileLayer
                    key={`raster-${vectorMode}`}
                    attribution={rasterFallback.attribution}
                    url={rasterFallback.url}
                    maxNativeZoom={rasterFallback.maxNativeZoom}
                    maxZoom={18}
                  />
                  {rasterFallback.overlayUrl && (
                    <TileLayer
                      key={`raster-overlay-${vectorMode}`}
                      url={rasterFallback.overlayUrl}
                      maxNativeZoom={rasterFallback.maxNativeZoom}
                      maxZoom={18}
                    />
                  )}
                </>
              )}

              <MapViewport establishments={filtered} selected={selected} visitor={visitor} hubFocus={hubFocus} />
              <CustomZoomControls
                onLocate={locateVisitor}
                locating={locating}
                onResetAbidjan={() => {
                  setVisitor(null);
                  setSelectedId(null);
                  setHubFocus({ center: ABIDJAN_CENTER, zoom: 12 });
                }}
              />
              <MarkerClusterGroup chunkedLoading showCoverageOnHover={false} spiderfyOnMaxZoom>
                {filtered.map((entry) => (
                  <Marker
                    key={entry.id}
                    position={[entry.latitude, entry.longitude]}
                    icon={iconFor(selectedId === entry.id, entry.categorie)}
                    eventHandlers={{
                      click: () => {
                        setVisitor(null);
                        setHubFocus(null);
                        setSelectedId(entry.id);
                      },
                    }}
                  />
                ))}
              </MarkerClusterGroup>
            </MapContainer>

            {/* Carte flottante unique d'informations détaillées sur l'établissement sélectionné */}
            {selected ? (
              <div className="absolute bottom-3 left-3 right-3 z-[950] overflow-hidden rounded-2xl border border-black/[0.06] bg-white/95 shadow-xl backdrop-blur-md sm:right-auto sm:w-[390px] dark:border-white/10 dark:bg-[#0e1011]/95">
                {selected.imageUrl && (
                  <div className="relative h-32 w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900">
                    <img
                      src={selected.imageUrl}
                      alt={selected.nom}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      aria-label="Fermer la fiche"
                      className="absolute right-2.5 top-2.5 rounded-full bg-black/55 p-1.5 text-white backdrop-blur-sm transition hover:bg-black/75"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="success">
                          <Building2 data-icon="inline-start" />
                          {selected.categorie}
                        </Badge>
                        <span className="text-[11px] font-medium text-[#5b6b80] dark:text-dark-on-surface-variant">
                          {selected.commune}
                        </span>
                        {visitor && (
                          <span className="font-mono text-[10px] font-bold text-[#1B787B] dark:text-[#76dcb4]">
                            · à {haversineKm(visitor, [selected.latitude, selected.longitude]).toFixed(1)} km
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-sm font-bold text-[#17231f] dark:text-white">
                        {selected.nom}
                      </h3>
                    </div>
                    {!selected.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setSelectedId(null)}
                        aria-label="Fermer la fiche"
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.08]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#5b6b80] dark:text-dark-on-surface-variant">{selected.adresse}</p>
                  {selected.description && (
                    <p className="mt-1.5 line-clamp-2 text-[11px] text-[#40516a] dark:text-dark-on-surface-variant">
                      {selected.description}
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {selected.specialites.slice(0, 4).map((sp) => (
                      <span
                        key={sp}
                        className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-[#17231f] dark:bg-white/[0.07] dark:text-zinc-200"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5 dark:border-white/10">
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${selected.latitude}&mlon=${selected.longitude}#map=16/${selected.latitude}/${selected.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5b6b80] hover:text-[#1B787B] dark:text-zinc-400 dark:hover:text-[#76dcb4]"
                    >
                      <Navigation className="h-3 w-3" /> Itinéraire
                    </a>
                    <div className="flex gap-2">
                      <Link
                        to={`/c/${selected.slug}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-black/10 px-2.5 py-1 text-xs font-semibold text-[#17231f] hover:border-[#1B787B] dark:border-white/15 dark:text-white dark:hover:border-[#76dcb4]"
                      >
                        Fiche <ExternalLink className="h-3 w-3" />
                      </Link>
                      <Link
                        to={`/reserver?cabinet=${encodeURIComponent(selected.slug)}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1B787B] px-3 py-1 text-xs font-semibold text-white hover:bg-[#145d5f]"
                      >
                        Prendre RDV
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
            </div>
          </div>

        </div>
        {locationError && <p role="status" className="mt-3 text-sm text-rose-700 dark:text-rose-300">{locationError}</p>}
      </div>
    </section>
  );
}
