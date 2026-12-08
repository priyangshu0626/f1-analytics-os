const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

export function getGeminiKey() {
  return process.env.GEMINI_API_KEY?.trim() || process.env.F1?.trim();
}

export function requestGemini(prompt: string, key: string, signal: AbortSignal, stream = false) {
  const model = encodeURIComponent(process.env.GEMINI_MODEL || "gemini-3.8-flash");
  const method = stream ? "streamGenerateContent?alt=sse" : "generateContent";

  return fetch(`${BASE_URL}/${model}:${method}`, {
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
