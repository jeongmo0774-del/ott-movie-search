const TMDB_API = "https://api.themoviedb.org/3";

export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export function posterUrl(
  path: string | null,
  size: "w92" | "w185" | "w342" | "w500" = "w185"
) {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export function logoUrl(path: string | null, size: "w45" | "w92" = "w92") {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export function getTmdbApiKey(): string | null {
  const key = process.env.TMDB_API_KEY;
  return key?.trim() || null;
}

export async function tmdbGet(
  path: string,
  params: Record<string, string | number | undefined> = {}
): Promise<Response> {
  const key = getTmdbApiKey();
  if (!key) {
    throw new Error("TMDB_API_KEY is not set");
  }
  const url = new URL(`${TMDB_API}${path}`);
  url.searchParams.set("api_key", key);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  return fetch(url.toString(), { cache: "no-store" });
}

export type WatchProvider = {
  logo_path: string | null;
  provider_id: number;
  provider_name: string;
  display_priority: number;
};

export type CountryWatchData = {
  link?: string;
  flatrate?: WatchProvider[];
  rent?: WatchProvider[];
  buy?: WatchProvider[];
};

export type WatchProvidersResponse = {
  id: number;
  results: Record<string, CountryWatchData>;
};
