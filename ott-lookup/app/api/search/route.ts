import { NextRequest, NextResponse } from "next/server";
import { getTmdbApiKey, tmdbGet } from "@/lib/tmdb";

export async function GET(request: NextRequest) {
  if (!getTmdbApiKey()) {
    return NextResponse.json(
      { error: "서버에 TMDB_API_KEY가 설정되어 있지 않습니다." },
      { status: 500 }
    );
  }

  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const type = request.nextUrl.searchParams.get("type") === "tv" ? "tv" : "movie";

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const path = type === "tv" ? "/search/tv" : "/search/movie";
  const res = await tmdbGet(path, {
    query: q,
    language: "ko-KR",
    include_adult: "false",
  });

  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json(
      { error: `TMDB 오류 (${res.status})`, detail: text.slice(0, 200) },
      { status: 502 }
    );
  }

  const data = await res.json();
  return NextResponse.json({
    type,
    page: data.page,
    results: data.results ?? [],
    total_results: data.total_results,
  });
}
