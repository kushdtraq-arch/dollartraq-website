/* The observations map is locked on the public carrier page, so Google Maps is never loaded. */
export function useGoogleMapsReady() {
  return false;
}
