import { requestGemini } from "@/lib/gemini-server";
import { z } from "zod";

const input = z.object({ prompt: z.string().trim().min(1).max(4000) });
const systemPrompt = "You are an F1 commercial strategy assistant. Be concise. Distinguish general advice from verified facts. You have no access to the dashboard or live metrics. Never invent figures.";

export async function POST(request: Request) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || (process.env.NODE_ENV === "production" && process.env.ENABLE_PUBLIC_COPILOT !== "true")) {
    return Response.json({ error: "Live Copilot is disabled on this deployment." }, { status: 503 });
  }

  const body = input.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Enter a question between 1 and 4,000 characters." }, { status: 400 });
  }

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(45_000)]);
    const upstream = await requestGemini(`${systemPrompt}\n\nUser question: ${body.data.prompt}`, key, signal, true);
    if (upstream.ok && upstream.body) {
      return new Response(upstream.body, {
        headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
      });
    }
    console.warn("Copilot provider returned status", upstream.status);
  } catch {
    console.warn("Copilot provider request failed or timed out");
  }

  return Response.json({ error: "Gemini is currently unavailable." }, { status: 502 });
}
