import { createServerFn } from "@tanstack/react-start";

const CAP_PROMPT = 900;

export const generateStill = createServerFn({ method: "POST" })
  .validator((input: { prompt: string }) => {
    const prompt = input?.prompt?.trim() ?? "";
    if (prompt.length < 20 || prompt.length > CAP_PROMPT) {
      throw new Error("Prompt is missing or too long");
    }
    return { prompt };
  })
  .handler(async ({ data }) => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) return { ok: false as const, error: "AI is not available in this environment" };

    const res = await fetch("https://api.x.ai/v1/images/generations", {
      method: "POST",
      signal: AbortSignal.timeout(20_000),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "grok-imagine-image",
        prompt: data.prompt,
        n: 1,
        response_format: "url",
        quality: "low",
        aspect_ratio: "16:9",
      }),
    });

    if (!res.ok) {
      return { ok: false as const, error: `Image call failed (${res.status})` };
    }

    const body = (await res.json()) as { data?: { url?: string }[] };
    const url = body.data?.[0]?.url;
    if (!url) return { ok: false as const, error: "No image came back" };
    return { ok: true as const, url };
  });
