"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { COUNTRY_OPTIONS } from "@/lib/countries";
import {
  type CountryWatchData,
  type WatchProvider,
  logoUrl,
  posterUrl,
} from "@/lib/tmdb";

type MediaType = "movie" | "tv";

type MovieResult = {
  id: number;
  title: string;
  release_date?: string;
  poster_path: string | null;
};

type TvResult = {
  id: number;
  name: string;
  first_air_date?: string;
  poster_path: string | null;
};

type StatusTone = "info" | "error";

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function sortProviders(list: WatchProvider[] | undefined): WatchProvider[] {
  if (!list?.length) return [];
  return [...list].sort((a, b) => a.display_priority - b.display_priority);
}

function GlassPanel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-white/10 bg-white/5 p-4 shadow-[0_10px_40px_rgba(0,0,0,0.35)] backdrop-blur ${className}`}
    >
      {children}
    </section>
  );
}

function StatusBox({ text, tone }: { text: string; tone: StatusTone }) {
  const toneClass =
    tone === "error"
      ? "border-red-400/40 bg-red-500/10 text-red-100"
      : "border-indigo-300/25 bg-indigo-500/10 text-indigo-100";

  return (
    <div className={`rounded-xl border px-3 py-2 text-sm ${toneClass}`}>{text}</div>
  );
}

function ProviderRow({ p }: { p: WatchProvider }) {
  const src = logoUrl(p.logo_path);
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 transition-colors hover:bg-white/[0.08]">
      {src ? (
        <Image
          src={src}
          alt=""
          width={36}
          height={36}
          className="h-9 w-9 shrink-0 rounded-md object-contain"
          unoptimized
        />
      ) : (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white/10 text-xs text-zinc-300">
          ?
        </div>
      )}
      <span className="text-sm font-medium text-zinc-100">{p.provider_name}</span>
    </li>
  );
}

function ProviderSection({
  title,
  items,
}: {
  title: string;
  items: WatchProvider[];
}) {
  if (!items.length) return null;
  return (
    <section className="space-y-2.5">
      <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-300">
        {title}
      </h3>
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((p) => (
          <ProviderRow key={`${p.provider_id}-${p.provider_name}`} p={p} />
        ))}
      </ul>
    </section>
  );
}

export function OttSearchClient() {
  const [mediaType, setMediaType] = useState<MediaType>("movie");
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 400);
  const [country, setCountry] = useState("KR");

  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [movieResults, setMovieResults] = useState<MovieResult[]>([]);
  const [tvResults, setTvResults] = useState<TvResult[]>([]);

  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [providersLoading, setProvidersLoading] = useState(false);
  const [providersError, setProvidersError] = useState<string | null>(null);
  const [countryData, setCountryData] = useState<CountryWatchData | null>(
    null
  );

  const debouncedOk = debouncedQuery.trim().length >= 2;

  useEffect(() => {
    setSelectedId(null);
    setCountryData(null);
    setProvidersError(null);
  }, [mediaType]);

  useEffect(() => {
    if (!debouncedOk) {
      setMovieResults([]);
      setTvResults([]);
      setSearchError(null);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    setSearchError(null);

    const run = async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(debouncedQuery.trim())}&type=${mediaType}`
        );
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error ?? "검색에 실패했습니다.");
        }
        if (cancelled) return;
        if (mediaType === "movie") {
          setMovieResults(json.results ?? []);
          setTvResults([]);
        } else {
          setTvResults(json.results ?? []);
          setMovieResults([]);
        }
      } catch (e) {
        if (!cancelled) {
          setSearchError(e instanceof Error ? e.message : "검색 오류");
          setMovieResults([]);
          setTvResults([]);
        }
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [debouncedOk, debouncedQuery, mediaType]);

  const fetchProviders = useCallback(
    async (id: number, type: MediaType) => {
      setProvidersLoading(true);
      setProvidersError(null);
      setCountryData(null);
      try {
        const path =
          type === "movie"
            ? `/api/movie/${id}/providers`
            : `/api/tv/${id}/providers`;
        const res = await fetch(path);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error ?? "제공처 정보를 불러오지 못했습니다.");
        }
        const results = json.results as Record<string, CountryWatchData> | undefined;
        const data = results?.[country] ?? null;
        setCountryData(data);
      } catch (e) {
        setProvidersError(
          e instanceof Error ? e.message : "제공처 정보 오류"
        );
      } finally {
        setProvidersLoading(false);
      }
    },
    [country]
  );

  useEffect(() => {
    if (selectedId == null) {
      setCountryData(null);
      setProvidersError(null);
      return;
    }
    void fetchProviders(selectedId, mediaType);
  }, [selectedId, country, mediaType, fetchProviders]);

  const resultsList = useMemo(() => {
    if (mediaType === "movie") {
      return movieResults.map((m) => ({
        id: m.id,
        title: m.title,
        date: m.release_date?.slice(0, 4) ?? "",
        poster: m.poster_path,
      }));
    }
    return tvResults.map((t) => ({
      id: t.id,
      title: t.name,
      date: t.first_air_date?.slice(0, 4) ?? "",
      poster: t.poster_path,
    }));
  }, [mediaType, movieResults, tvResults]);

  const flatrate = sortProviders(countryData?.flatrate);
  const rent = sortProviders(countryData?.rent);
  const buy = sortProviders(countryData?.buy);
  const hasAny = flatrate.length + rent.length + buy.length > 0;

  const selectedMeta = resultsList.find((r) => r.id === selectedId);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
      <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#11182b] via-[#0f1730] to-[#0b1122] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-sky-400/25 blur-3xl" />
        <div className="relative z-10 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200/90">
            Streaming Discovery
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            OTT 제공처 찾기
          </h1>
          <p className="max-w-2xl text-sm text-zinc-300 sm:text-base">
            TMDB 데이터를 기반으로 국가별 구독, 대여, 구매 제공처를 한눈에 확인하세요.
          </p>
        </div>
      </header>

      <GlassPanel className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="flex gap-2">
            <span className="sr-only">종류</span>
            <button
              type="button"
              onClick={() => setMediaType("movie")}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                mediaType === "movie"
                  ? "border-indigo-300/60 bg-indigo-400/20 text-white shadow-[0_0_22px_rgba(124,140,255,0.4)]"
                  : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
              }`}
            >
              영화
            </button>
            <button
              type="button"
              onClick={() => setMediaType("tv")}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                mediaType === "tv"
                  ? "border-indigo-300/60 bg-indigo-400/20 text-white shadow-[0_0_22px_rgba(124,140,255,0.4)]"
                  : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
              }`}
            >
              TV 시리즈
            </button>
          </div>

          <label className="flex flex-col gap-1.5 text-sm sm:min-w-[220px]">
            <span className="font-medium text-zinc-300">국가</span>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-zinc-100 outline-none transition focus:border-indigo-300/60 focus:ring-2 focus:ring-indigo-300/30"
            >
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm sm:min-w-[280px]">
            <span className="font-medium text-zinc-300">검색</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={mediaType === "movie" ? "영화 제목" : "시리즈 제목"}
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-indigo-300/60 focus:ring-2 focus:ring-indigo-300/30"
              autoComplete="off"
            />
          </label>
        </div>
      </GlassPanel>

      <div className="grid flex-1 gap-6 lg:grid-cols-2 lg:items-start">
        <GlassPanel className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-300">
            검색 결과
          </h2>
          {!debouncedOk && (
            <StatusBox text="두 글자 이상 입력하면 검색됩니다." tone="info" />
          )}
          {debouncedOk && searchLoading && (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-300" />
              검색 중...
            </div>
          )}
          {debouncedOk && searchError && (
            <StatusBox text={searchError} tone="error" />
          )}
          {debouncedOk && !searchLoading && !searchError && resultsList.length === 0 && (
            <StatusBox text="검색 결과가 없습니다." tone="info" />
          )}
          <ul className="max-h-[min(460px,55vh)] space-y-2 overflow-y-auto pr-1">
            {resultsList.map((r) => {
              const active = selectedId === r.id;
              const pSrc = posterUrl(r.poster, "w92");
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-2.5 py-2 text-left transition ${
                      active
                        ? "border-indigo-300/70 bg-indigo-400/20 shadow-[0_0_26px_rgba(124,140,255,0.35)]"
                        : "border-white/5 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.08]"
                    }`}
                  >
                    {pSrc ? (
                      <Image
                        src={pSrc}
                        alt=""
                        width={40}
                        height={60}
                        className="h-[60px] w-10 shrink-0 rounded-md object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="flex h-[60px] w-10 shrink-0 items-center justify-center rounded-md bg-white/10 text-xs text-zinc-300">
                        없음
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-zinc-100">{r.title}</div>
                      {r.date && <div className="text-xs text-zinc-400">{r.date}</div>}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </GlassPanel>

        <GlassPanel className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-300">
            선택한 작품 · {country} 제공처
          </h2>
          {selectedId == null && (
            <StatusBox text="왼쪽 목록에서 작품을 선택하세요." tone="info" />
          )}
          {selectedId != null && selectedMeta && (
            <p className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-200">
              <span className="font-semibold text-zinc-100">{selectedMeta.title}</span>
              {selectedMeta.date && <span className="text-zinc-400"> · {selectedMeta.date}</span>}
            </p>
          )}
          {selectedId != null && providersLoading && (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-sky-300" />
              제공처 불러오는 중...
            </div>
          )}
          {selectedId != null && providersError && (
            <StatusBox text={providersError} tone="error" />
          )}
          {selectedId != null && !providersLoading && !providersError && !hasAny && (
            <StatusBox
              text="이 국가에서는 TMDB에 등록된 스트리밍·대여·구매 정보가 없거나 해당 작품이 없을 수 있습니다."
              tone="info"
            />
          )}
          {selectedId != null && !providersLoading && !providersError && hasAny && (
            <div className="space-y-6">
              <ProviderSection title="구독(스트리밍)" items={flatrate} />
              <ProviderSection title="대여" items={rent} />
              <ProviderSection title="구매" items={buy} />
            </div>
          )}
        </GlassPanel>
      </div>

      <footer className="mt-auto rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 text-xs leading-relaxed text-zinc-400">
        <p>
          이 앱은{" "}
          <a
            href="https://www.themoviedb.org/"
            className="underline decoration-zinc-500/70 transition hover:text-zinc-100"
            target="_blank"
            rel="noopener noreferrer"
          >
            TMDB
          </a>
          API를 사용합니다. 제공처 데이터는{" "}
          <a
            href="https://www.justwatch.com/"
            className="underline decoration-zinc-500/70 transition hover:text-zinc-100"
            target="_blank"
            rel="noopener noreferrer"
          >
            JustWatch
          </a>
          에서 제공됩니다. 실제 시청 가능 여부는 각 서비스에서 확인하세요.
        </p>
      </footer>
    </div>
  );
}
