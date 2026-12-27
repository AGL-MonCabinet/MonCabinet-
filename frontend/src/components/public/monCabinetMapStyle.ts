import type { StyleSpecification } from 'maplibre-gl';
import { setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

if (typeof window !== 'undefined' && typeof setWorkerUrl === 'function') {
  setWorkerUrl(maplibreWorkerUrl);
}

const OPENFREEMAP_POSITRON_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

let baseStylePromise: Promise<StyleSpecification> | null = null;

async function loadBaseStyle(): Promise<StyleSpecification> {
  if (!baseStylePromise) {
    baseStylePromise = fetch(OPENFREEMAP_POSITRON_STYLE_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<StyleSpecification>;
      })
      .catch((err) => {
        baseStylePromise = null;
        throw err;
      });
  }
  return baseStylePromise;
}

const LIGHT_PALETTE = {
  background: '#EFF4F2',
  park: '#C8E6D9',
  wood: '#B7DEC9',
  residential: '#E4EDE9',
  water: '#7CC7C2',
  waterLine: '#56AFA9',
  building: '#D3E1DC',
  buildingOutline: '#B3C9C2',
  motorwayInner: '#1B787B',
  motorwayCasing: '#FFFFFF',
  majorRoadInner: '#FFFFFF',
  majorRoadCasing: '#A8C5BE',
  minorRoad: '#FFFFFF',
  minorRoadCasing: '#D2E0DC',
  railway: '#92AFA8',
  boundary: '#1B787B',
  labelPrimary: '#10211C',
  labelSecondary: '#314740',
  labelWater: '#0C585B',
  labelHalo: '#FFFFFF',
};

const DARK_PALETTE = {
  background: '#0F1516',
  park: '#15342B',
  wood: '#112B23',
  residential: '#141D1E',
  water: '#0C3538',
  waterLine: '#1A5A5E',
  building: '#1D292B',
  buildingOutline: '#2B3D40',
  motorwayInner: '#3AA39C',
  motorwayCasing: '#0A1415',
  majorRoadInner: '#2B3F42',
  majorRoadCasing: '#121C1D',
  minorRoad: '#1F2C2E',
  minorRoadCasing: '#131A1B',
  railway: '#385450',
  boundary: '#76DCB4',
  labelPrimary: '#F3F7F5',
  labelSecondary: '#B2C8C2',
  labelWater: '#76DCB4',
  labelHalo: '#0F1516',
};

export async function getMonCabinetVectorStyle(mode: 'light' | 'dark'): Promise<StyleSpecification> {
  const base = await loadBaseStyle();
  const cloned = JSON.parse(JSON.stringify(base)) as StyleSpecification;
  const p = mode === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;

  cloned.name = mode === 'dark' ? 'MonCabinet Nuit Vectorielle' : 'MonCabinet Clinique Vectorielle';

  cloned.layers = cloned.layers.map((layer) => {
    const id = layer.id.toLowerCase();
    const paint = ((layer as { paint?: Record<string, unknown> }).paint ??= {});

    if (layer.type === 'background') {
      paint['background-color'] = p.background;
      return layer;
    }

    if (id === 'water' || id.includes('water_')) {
      if (layer.type === 'fill') paint['fill-color'] = p.water;
      return layer;
    }

    if (id === 'waterway') {
      paint['line-color'] = p.waterLine;
      return layer;
    }

    if (id === 'park') {
      paint['fill-color'] = p.park;
      return layer;
    }

    if (id === 'landcover_wood') {
      paint['fill-color'] = p.wood;
      return layer;
    }

    if (id === 'landuse_residential') {
      paint['fill-color'] = p.residential;
      return layer;
    }

    if (id === 'building') {
      paint['fill-color'] = p.building;
      paint['fill-outline-color'] = p.buildingOutline;
      return layer;
    }

    if (id.includes('motorway') && id.includes('inner')) {
      paint['line-color'] = p.motorwayInner;
      return layer;
    }
    if (id.includes('motorway') && id.includes('casing')) {
      paint['line-color'] = p.motorwayCasing;
      return layer;
    }
    if (id.includes('major') && id.includes('inner')) {
      paint['line-color'] = p.majorRoadInner;
      return layer;
    }
    if (id.includes('major') && id.includes('casing')) {
      paint['line-color'] = p.majorRoadCasing;
      return layer;
    }
    if (id.includes('minor') || id.includes('path')) {
      if (layer.type === 'line') {
        paint['line-color'] = p.minorRoad;
      }
      return layer;
    }
    if (id.includes('railway')) {
      paint['line-color'] = p.railway;
      return layer;
    }

    if (id.startsWith('boundary')) {
      paint['line-color'] = p.boundary;
      return layer;
    }

    if (layer.type === 'symbol') {
      if (id.includes('water')) {
        paint['text-color'] = p.labelWater;
      } else if (id.includes('city') || id.includes('country') || id.includes('state') || id.includes('town')) {
        paint['text-color'] = p.labelPrimary;
      } else {
        paint['text-color'] = p.labelSecondary;
      }
      paint['text-halo-color'] = p.labelHalo;
      paint['text-halo-width'] = 1.4;
      return layer;
    }

    return layer;
  });

  return cloned;
}

export function supportsWebGL(): boolean {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') return false;
  if (navigator.userAgent.toLowerCase().includes('jsdom')) return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')
    );
  } catch {
    return false;
  }
}
