export async function* streamGemini(prompt: string): AsyncGenerator<string> {
  const response = await fetch("/api/copilot", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok || !response.body) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || "Copilot is currently unavailable.");
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let hasText = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += done ? "\n" : value;
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") break;

        const event = JSON.parse(data);
        const parts = event.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) {
          if (typeof part.text === "string" && part.text && !part.thought) {
            hasText = true;
            yield part.text;
          }
        }
      }

      if (done) break;
    }
    if (!hasText) throw new Error("Gemini returned an empty response. Try rephrasing your question.");
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
