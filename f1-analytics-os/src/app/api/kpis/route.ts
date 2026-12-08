import { NextResponse } from "next/server";
import { getOrFetch } from "@/lib/cache";
import { fetchDriverStandings, fetchConstructorStandings, fetchRaceSchedule } from "@/lib/services/f1-api";
import { fetchF1ChannelStats } from "@/lib/services/youtube-api";
import { fetchF1News } from "@/lib/services/news-api";
import { analyzeSentiment, aggregateSentiment } from "@/lib/services/sentiment-api";
import { computeRealKPIs } from "@/lib/analytics";

export async function GET() {
  try {
    const kpis = await getOrFetch("kpis", async () => {
      const [drivers, constructors, ytChannels, news, schedule] = await Promise.all([
        getOrFetch("standings:drivers", fetchDriverStandings),
        getOrFetch("standings:constructors", fetchConstructorStandings),
        getOrFetch("youtube:channels", fetchF1ChannelStats),
        getOrFetch("news", () => fetchF1News(10)),
        getOrFetch("schedule", fetchRaceSchedule),
      ]);

      const today = new Date().toISOString().split("T")[0];
      const racesCompleted = schedule.filter((r) => r.date < today).length;

      const sentiment = aggregateSentiment(await analyzeSentiment(news.map((article) => article.title)));
      return computeRealKPIs(drivers, constructors, ytChannels, news, sentiment.score, racesCompleted, schedule.length);
    });

    return NextResponse.json({
      data: kpis,
      live: true,
      dataType: "LIVE DATA + CALCULATED",
      sources: ["Jolpica F1 API", "YouTube Data API", "GNews", "NewsData.io", "HuggingFace"],
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ data: [], live: false, dataType: "UNAVAILABLE", timestamp: new Date().toISOString() });
  }
}
