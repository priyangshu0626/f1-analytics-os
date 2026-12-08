import { getGeminiKey, requestGemini } from "@/lib/gemini-server";
import { z } from "zod";

const input = z.object({ prompt: z.string().trim().min(1).max(4000) });
const MAX_REQUEST_BYTES = 24_100;

async function readJson(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let length = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode());
      length += value.byteLength;
      if (length > MAX_REQUEST_BYTES) throw new RangeError("Request too large");
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

const systemPrompt = "You are an F1 commercial strategy assistant. Be concise. Distinguish general advice from verified facts. You have no access to the dashboard or live metrics. Never invent figures.";

export async function POST(request: Request) {
  const key = getGeminiKey();
  if (!key || (process.env.NODE_ENV === "production" && process.env.ENABLE_PUBLIC_COPILOT !== "true")) {
    return Response.json({ error: "Live Copilot is disabled on this deployment." }, { status: 503 });
  }

  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Cross-site requests are disabled." }, { status: 403 });
  }
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return Response.json({ error: "Send a JSON request." }, { status: 415 });
  }

  let payload: unknown;
  try {
    payload = await readJson(request);
  } catch (error) {
    const tooLarge = error instanceof RangeError;
    return Response.json({ error: tooLarge ? "Request too large." : "Invalid JSON." },
      { status: tooLarge ? 413 : 400 });
  }
  const body = input.safeParse(payload);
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
