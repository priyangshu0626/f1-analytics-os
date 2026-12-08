import { NextResponse } from "next/server";
import { getCache } from "@/lib/cache";

export async function GET() {
  const sentiment = getCache<{ score: number; positive: number; neutral: number; negative: number }>("sentiment");
  return NextResponse.json({
    data: sentiment || null,
    live: !!sentiment,
    timestamp: new Date().toISOString(),
  });
}
