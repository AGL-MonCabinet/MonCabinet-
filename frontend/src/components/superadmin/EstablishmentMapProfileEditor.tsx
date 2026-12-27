import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { CheckCircle2, ExternalLink, MapPin, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { UI_TEST_MODE_ENABLED } from '../../lib/uiTestApi';
import type { MapProfileSettings, StatutDossierCabinet } from '../../types/api';
import { Button } from '../ui/Button';
import { ErrorState, Skeleton } from '../ui/DataFeedback';
import { toast } from '../ui/Toast';

type GeocodeCandidate = {
  lat: string;
  lon: string;
  display_name: string;
};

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

function RecenterMap({ position }: { position: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView(position, 15);
  }, [map, position]);
  return null;
}

export function EstablishmentMapProfileEditor({
  cabinetId,
  address,
  commune,
  city,
  dossierStatus,
}: {
  cabinetId: number;
  address: string;
  commune: string;
  city: string;
  dossierStatus: StatutDossierCabinet;
}) {
  const [settings, setSettings] = useState<MapProfileSettings | null>(null);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [coordonneesValidees, setCoordonneesValidees] = useState(false);
  const [profilPublie, setProfilPublie] = useState(false);
  const [candidates, setCandidates] = useState<GeocodeCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [geocoding, setGeocoding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latitudeValue = Number(latitude);
  const longitudeValue = Number(longitude);
  const hasCoordinates =
    latitude.trim() !== '' &&
    longitude.trim() !== '' &&
    Number.isFinite(latitudeValue) &&
    Number.isFinite(longitudeValue) &&
    latitudeValue >= -90 &&
    latitudeValue <= 90 &&
    longitudeValue >= -180 &&
    longitudeValue <= 180;
  const position: [number, number] | null = hasCoordinates ? [latitudeValue, longitudeValue] : null;
  const canPublish =
    hasCoordinates &&
    coordonneesValidees &&
    settings?.actif === true &&
    dossierStatus === 'APPROUVE';

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const current = await apiFetch<MapProfileSettings>(
        `/api/super-admin/establishments/${cabinetId}/map-profile`
      );
      setSettings(current);
      setLatitude(current.latitude == null ? '' : String(current.latitude));
      setLongitude(current.longitude == null ? '' : String(current.longitude));
      setCoordonneesValidees(current.coordonneesValidees);
      setProfilPublie(current.profilPublie);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [cabinetId, dossierStatus]);

  const coordinatesChanged = (lat: number, lon: number) => {
    setLatitude(lat.toFixed(6));
    setLongitude(lon.toFixed(6));
    setCoordonneesValidees(false);
    setProfilPublie(false);
  };

  const geocodeAddress = async () => {
    setGeocoding(true);
    setCandidates([]);
    try {
      if (UI_TEST_MODE_ENABLED) {
        setCandidates([{
          lat: '5.359900',
          lon: '-3.967500',
          display_name: `${address}, ${commune}, ${city}, Côte d’Ivoire (simulation)`,
        }]);
        return;
      }
      const query = encodeURIComponent(`${address}, ${commune}, ${city}, Côte d’Ivoire`);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${query}`,
        { headers: { Accept: 'application/json' } }
      );
      if (!response.ok) throw new Error('Le service de géocodage est indisponible.');
      const results = (await response.json()) as GeocodeCandidate[];
      setCandidates(results);
      if (results.length === 0) toast.error('Aucun résultat', 'Vérifiez l’adresse ou placez le repère manuellement sur la carte.');
    } catch (err) {
      toast.error('Géocodage impossible', (err as Error).message);
    } finally {
      setGeocoding(false);
    }
  };

  const save = async () => {
    if (profilPublie && !canPublish) {
      toast.error('Publication impossible', 'Une position vérifiée et un dossier approuvé sont nécessaires.');
      return;
    }
    if ((latitude.trim() === '') !== (longitude.trim() === '') || (latitude.trim() !== '' && !hasCoordinates)) {
      toast.error('Coordonnées invalides', 'Saisissez une latitude et une longitude valides.');
      return;
    }
    setSaving(true);
    try {
      const updated = await apiFetch<MapProfileSettings>(
        `/api/super-admin/establishments/${cabinetId}/map-profile`,
        {
          method: 'PUT',
          body: JSON.stringify({
            latitude: hasCoordinates ? latitudeValue : null,
            longitude: hasCoordinates ? longitudeValue : null,
            coordonneesValidees,
            profilPublie,
          }),
        }
      );
      setSettings(updated);
      setCoordonneesValidees(updated.coordonneesValidees);
      setProfilPublie(updated.profilPublie);
      toast.success('Profil cartographique enregistré', updated.profilPublie ? 'L’établissement est publié sur la carte.' : 'La position a été enregistrée.');
    } catch (err) {
      toast.error('Enregistrement impossible', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const markerPosition = useMemo(() => position, [latitude, longitude]);

  if (loading && !settings) return <Skeleton className="h-96 w-full" />;
  if (error || !settings) return <ErrorState message={error ?? 'Profil cartographique introuvable'} onRetry={() => void load()} />;

  return (
    <section className="card-surface space-y-5 p-6">
      <div>
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <MapPin className="h-4 w-4 text-light-primary" /> Localisation sur la carte publique
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Recherchez l’adresse ou placez le repère sur la carte, puis vérifiez la position avant publication.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="secondary" onClick={() => void geocodeAddress()} loading={geocoding} icon={<Search className="h-4 w-4" />}>
          Rechercher cette adresse
        </Button>
        <a
          href="https://nominatim.openstreetmap.org/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs text-light-on-surface-variant hover:text-light-primary dark:text-dark-on-surface-variant"
        >
          Géocodage OpenStreetMap <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {candidates.length > 0 && (
        <div className="space-y-2" aria-label="Résultats de géocodage">
          <p className="text-xs font-semibold">Choisissez une proposition, puis vérifiez le repère :</p>
          {candidates.map((candidate) => (
            <button
              type="button"
              key={`${candidate.lat},${candidate.lon}`}
              onClick={() => coordinatesChanged(Number(candidate.lat), Number(candidate.lon))}
              className="block w-full rounded-lg border border-light-outline-variant px-3 py-2 text-left text-xs transition hover:border-light-primary dark:border-dark-outline-variant"
            >
              {candidate.display_name}
            </button>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
        <MapContainer
          center={position ?? ABIDJAN_CENTER}
          zoom={position ? 15 : 11}
          scrollWheelZoom
          className="establishment-map"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onChoose={coordinatesChanged} />
          <RecenterMap position={position} />
          {markerPosition && (
            <Marker
              position={markerPosition}
              icon={locationIcon}
              draggable
              eventHandlers={{
                dragend(event) {
                  const marker = event.target as L.Marker;
                  const point = marker.getLatLng();
                  coordinatesChanged(point.lat, point.lng);
                },
              }}
            />
          )}
        </MapContainer>
      </div>
      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Cliquez sur la carte ou déplacez le repère pour ajuster. La position n’est jamais publiée sans validation explicite.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium">
          Latitude
          <input
            type="number"
            step="any"
            min="-90"
            max="90"
            value={latitude}
            onChange={(event) => {
              setLatitude(event.target.value);
              setCoordonneesValidees(false);
              setProfilPublie(false);
            }}
            className="mt-1 h-10 w-full rounded-lg border border-light-outline-variant bg-light-surface px-3 text-sm dark:border-dark-outline-variant dark:bg-dark-surface-container dark:text-dark-on-surface dark:[color-scheme:dark]"
          />
        </label>
        <label className="text-xs font-medium">
          Longitude
          <input
            type="number"
            step="any"
            min="-180"
            max="180"
            value={longitude}
            onChange={(event) => {
              setLongitude(event.target.value);
              setCoordonneesValidees(false);
              setProfilPublie(false);
            }}
            className="mt-1 h-10 w-full rounded-lg border border-light-outline-variant bg-light-surface px-3 text-sm dark:border-dark-outline-variant dark:bg-dark-surface-container dark:text-dark-on-surface dark:[color-scheme:dark]"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-light-surface-container p-4 dark:bg-dark-surface-container">
        <div>
          <p className="text-sm font-semibold">Validation de la position</p>
          <p className="mt-0.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {coordonneesValidees ? 'Position confirmée par un administrateur.' : 'Confirmez après avoir vérifié l’emplacement sur la carte.'}
          </p>
        </div>
        <Button
          type="button"
          variant={coordonneesValidees ? 'secondary' : 'primary'}
          disabled={!hasCoordinates}
          onClick={() => setCoordonneesValidees(true)}
          icon={<CheckCircle2 className="h-4 w-4" />}
        >
          {coordonneesValidees ? 'Position vérifiée' : 'Confirmer la position'}
        </Button>
      </div>

      <label className={`flex items-start gap-3 rounded-xl border border-light-outline-variant p-4 dark:border-dark-outline-variant ${!canPublish && !profilPublie ? 'opacity-75' : ''}`}>
        <input
          type="checkbox"
          checked={profilPublie}
          disabled={!canPublish && !profilPublie}
          onChange={(event) => setProfilPublie(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#1B787B]"
        />
        <span>
          <span className="block text-sm font-semibold">Publier sur la carte publique</span>
          <span className="mt-1 block text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Disponible uniquement pour un établissement actif, approuvé et dont la position est vérifiée.
          </span>
        </span>
      </label>
      <Button type="button" variant="primary" loading={saving} onClick={() => void save()}>
        Enregistrer la localisation
      </Button>
    </section>
  );
}
