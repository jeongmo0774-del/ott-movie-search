import { NextRequest, NextResponse } from "next/server";
import { getTmdbApiKey, tmdbGet } from "@/lib/tmdb";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  if (!getTmdbApiKey()) {
    return NextResponse.json(
      { error: "서버에 TMDB_API_KEY가 설정되어 있지 않습니다." },
      { status: 500 }
    );
  }

  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId) || numericId <= 0) {
    return NextResponse.json({ error: "잘못된 영화 ID" }, { status: 400 });
  }

  const res = await tmdbGet(`/movie/${numericId}/watch/providers`);
  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json(
      { error: `TMDB 오류 (${res.status})`, detail: text.slice(0, 200) },
      { status: 502 }
    );
  }

  const data = await res.json();
  return NextResponse.json(data);
}
