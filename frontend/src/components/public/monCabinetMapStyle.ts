import type { StyleSpecification } from 'maplibre-gl';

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
  background: '#F4F8F7',
  park: '#D8EFE6',
  wood: '#CDE8DD',
  residential: '#EBF3F0',
  water: '#A7DDD8',
  waterLine: '#84CCC6',
  building: '#DFECE7',
  buildingOutline: '#C4DBD4',
  motorwayInner: '#1B787B',
  motorwayCasing: '#FFFFFF',
  majorRoadInner: '#FFFFFF',
  majorRoadCasing: '#BDD7D2',
  minorRoad: '#FFFFFF',
  minorRoadCasing: '#DCE8E4',
  railway: '#A9C2BC',
  boundary: '#006C4A',
  labelPrimary: '#10264A',
  labelSecondary: '#2F4F4F',
  labelWater: '#0F6E69',
  labelHalo: '#FFFFFF',
};

const DARK_PALETTE = {
  background: '#0D1412',
  park: '#122922',
  wood: '#0F241E',
  residential: '#121C19',
  water: '#0A282A',
  waterLine: '#113A3D',
  building: '#172521',
  buildingOutline: '#243832',
  motorwayInner: '#15966A',
  motorwayCasing: '#08120F',
  majorRoadInner: '#213731',
  majorRoadCasing: '#0E1916',
  minorRoad: '#182823',
  minorRoadCasing: '#101B18',
  railway: '#2D473F',
  boundary: '#58B894',
  labelPrimary: '#EAF4F1',
  labelSecondary: '#A8C5BC',
  labelWater: '#6FE3B5',
  labelHalo: '#0D1412',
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
