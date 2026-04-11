/** Strip common ```json / ``` wrappers from model output. */
export function stripMarkdownCodeFence(text: string): string {
  return text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*$/g, '')
    .trim();
}

export function parseJsonFromAiText<T = unknown>(
  text: string
): { ok: true; data: T } | { ok: false; error: string } {
  const cleaned = stripMarkdownCodeFence(text);
  try {
    const data = JSON.parse(cleaned) as T;
    return { ok: true, data };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Invalid JSON';
    return { ok: false, error: msg };
  }
}

/** Vertex `GenerateContentResponse`-style text extraction (minimal typing). */
export function textFromVertexResponse(response: {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
}): string {
  return response.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}
