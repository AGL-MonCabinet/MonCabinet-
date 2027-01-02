export const TRACKING_TOKEN_HEADER = 'X-Suivi-Token';

const keyFor = (numeroDossier: string) => `moncabinet:suivi-token:${numeroDossier.trim().toUpperCase()}`;

export function saveTrackingToken(numeroDossier: string, token: string | null | undefined): void {
  if (!token) return;
  try {
    window.localStorage.setItem(keyFor(numeroDossier), token);
  } catch {
    // Storage unavailable (private browsing), token remains available in page state.
  }
}

export function getTrackingToken(numeroDossier: string): string | null {
  try {
    return window.localStorage.getItem(keyFor(numeroDossier));
  } catch {
    return null;
  }
}

export function trackingHeaders(numeroDossier: string): Record<string, string> {
  const token = getTrackingToken(numeroDossier);
  return token ? { [TRACKING_TOKEN_HEADER]: token } : {};
}
