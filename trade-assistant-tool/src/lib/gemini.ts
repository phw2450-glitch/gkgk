export interface GeminiConfig {
  apiKey?: string;
  model: string;
}

export type GeminiPromptPart =
  | {
      type: "text";
      text: string;
    }
  | {
      type: "image";
      mimeType: string;
      data: string;
    };

interface GenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
    finishReason?: string;
  }>;
  promptFeedback?: {
    blockReason?: string;
    blockReasonMessage?: string;
  };
}

interface EmbedContentResponse {
  embedding?: {
    values?: number[];
  };
}

function buildRequestPart(part: GeminiPromptPart): Record<string, unknown> {
  if (part.type === "text") {
    return { text: part.text };
  }

  return {
    inline_data: {
      mime_type: part.mimeType,
      data: part.data,
    },
  };
}

function extractCandidateText(payload: GenerateContentResponse): string {
  const text = payload.candidates
    ?.flatMap((candidate) => candidate.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (text) {
    return text;
  }

  const blockReason = payload.promptFeedback?.blockReason;
  const blockMessage = payload.promptFeedback?.blockReasonMessage;
  if (blockReason || blockMessage) {
    throw new Error(`Gemini 응답이 차단되었습니다: ${blockReason ?? "unknown"} ${blockMessage ?? ""}`.trim());
  }

  const finishReason = payload.candidates?.[0]?.finishReason;
  throw new Error(`Gemini 응답에 JSON 본문이 없습니다.${finishReason ? ` finishReason=${finishReason}` : ""}`);
}

export async function requestStructuredOutput<T>(
  config: GeminiConfig,
  body: {
    instruction?: string;
    parts: GeminiPromptPart[];
    schema: Record<string, unknown>;
    temperature?: number;
  },
): Promise<T> {
  if (!config.apiKey) {
    throw new Error("GEMINI_API_KEY가 설정되지 않았습니다.");
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": config.apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              ...(body.instruction ? [{ text: body.instruction }] : []),
              ...body.parts.map(buildRequestPart),
            ],
          },
        ],
        generationConfig: {
          temperature: body.temperature ?? 0.1,
          responseMimeType: "application/json",
          responseJsonSchema: body.schema,
        },
      }),
    },
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Gemini 응답 실패: ${response.status} ${text}`);
  }

  const payload = (await response.json()) as GenerateContentResponse;
  return JSON.parse(extractCandidateText(payload)) as T;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;

  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, Math.min(index + chunkSize, bytes.length));
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

export function buildImagePart(input: { contentType: string; base64Data: string }): GeminiPromptPart {
  return {
    type: "image",
    mimeType: input.contentType,
    data: input.base64Data,
  };
}

export async function requestTextEmbedding(
  apiKey: string | undefined,
  model: string,
  input: string,
): Promise<number[]> {
  if (!apiKey || !input.trim()) {
    return [];
  }

  const normalizedModel = model.startsWith("models/") ? model : `models/${model}`;
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/${encodeURIComponent(normalizedModel)}:embedContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        model: normalizedModel,
        content: {
          parts: [{ text: input }],
        },
      }),
    },
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Gemini 임베딩 실패: ${response.status} ${text}`);
  }

  const payload = (await response.json()) as EmbedContentResponse;
  return payload.embedding?.values ?? [];
}
