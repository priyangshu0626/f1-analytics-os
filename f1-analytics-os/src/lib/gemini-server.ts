const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

export function getGeminiKey() {
  return process.env.GEMINI_API_KEY?.trim() || process.env.F1?.trim();
}

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const SECONDARY_MODEL = "gemini-3.8-flash";

export async function requestGemini(prompt: string, key: string, signal: AbortSignal, stream = false) {
  const configuredModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const response = await generate(configuredModel, prompt, key, signal, stream);
  const fallbackModel = configuredModel === DEFAULT_MODEL ? SECONDARY_MODEL : DEFAULT_MODEL;
  if (![429, 503].includes(response.status)) return response;

  await response.body?.cancel();
  return generate(fallbackModel, prompt, key, signal, stream);
}

function generate(model: string, prompt: string, key: string, signal: AbortSignal, stream: boolean) {
  const method = stream ? "streamGenerateContent?alt=sse" : "generateContent";

  return fetch(`${BASE_URL}/${encodeURIComponent(model)}:${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    cache: "no-store",
    signal,
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 4096,
        ...(stream ? {} : { responseMimeType: "application/json" }),
      },
    }),
  });
}
