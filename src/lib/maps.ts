/** Convert a Google Maps share/search URL into a URL that can be embedded. */
export function getMapEmbedUrl(mapLink?: string | null, address?: string | null) {
  const value = mapLink?.trim();

  if (value) {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase();
      const isGoogleMaps =
        host === "maps.google.com" ||
        host === "google.com" ||
        host.endsWith(".google.com");

      if (isGoogleMaps && url.pathname.startsWith("/maps")) {
        if (url.pathname.startsWith("/maps/embed") || url.searchParams.get("output") === "embed") {
          return url.toString();
        }

        const query =
          url.searchParams.get("query") ||
          url.searchParams.get("q") ||
          url.searchParams.get("destination");
        if (query) {
          return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
        }
      }
    } catch {
      // Invalid or unsupported map links fall back to the configured address.
    }
  }

  const place = address?.trim();
  return place
    ? `https://www.google.com/maps?q=${encodeURIComponent(place)}&output=embed`
    : "";
}
