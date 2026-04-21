import { buildImagePart, requestStructuredOutput } from "../gemini";

import type { ClassifiedImage, QualityLabel, UploadedImageAsset } from "./types";

interface ClassificationResponse {
  items: Array<{
    index: number;
    chartSource: "toss" | "unsupported";
    sourceConfidence: number;
    timeframe: "1분봉" | "10분봉" | "unknown";
    confidence: number;
    qualityLabel: QualityLabel;
    qualityScore: number;
    visibleSymbol: string;
    visiblePrice: number;
    notes: string;
  }>;
}

function fallbackQuality(fileSize: number): { qualityLabel: QualityLabel; qualityScore: number } {
  if (fileSize >= 300_000) {
    return { qualityLabel: "good", qualityScore: 86 };
  }
  if (fileSize >= 120_000) {
    return { qualityLabel: "fair", qualityScore: 64 };
  }
  return { qualityLabel: "poor", qualityScore: 34 };
}

function fallbackClassify(images: UploadedImageAsset[]): ClassifiedImage[] {
  return images.map((image) => {
    const quality = fallbackQuality(image.fileSize);
    return {
      ...image,
      chartSource: "toss",
      sourceConfidence: 18,
      timeframe: "unknown",
      classificationConfidence: 20,
      qualityLabel: quality.qualityLabel,
      qualityScore: quality.qualityScore,
      classificationNotes: "Gemini 비전이 설정되지 않아 토스 차트 기준 임시 분류를 사용했습니다.",
      visibleSymbol: "",
      visiblePrice: 0,
    };
  });
}

export async function classifyImages(input: {
  apiKey?: string;
  model: string;
  images: UploadedImageAsset[];
}): Promise<ClassifiedImage[]> {
  if (!input.images.length) {
    return [];
  }

  if (!input.apiKey) {
    return fallbackClassify(input.images);
  }

  let response: ClassificationResponse;
  try {
    response = await requestStructuredOutput<ClassificationResponse>(
      { apiKey: input.apiKey, model: input.model },
      {
        instruction:
          "너는 미국 주식 단타용 토스증권 차트 스크린샷 분류기다. 각 이미지에 대해 먼저 chartSource를 toss 또는 unsupported로 분류해라. 토스증권 모바일 차트 UI가 아니면 unsupported다. toss로 판정된 이미지에만 화면 하단 시간 버튼과 차트 맥락을 읽고 timeframe을 1분봉, 10분봉, unknown 중 하나로 분류해라. 확실하지 않으면 unknown을 선택해라. qualityScore는 0~100 정수, qualityLabel은 good/fair/poor, visiblePrice는 읽히지 않으면 0, visibleSymbol은 읽히지 않으면 빈 문자열로 넣어라. notes는 한 문장으로 짧게 작성한다.",
        parts: [
          {
            type: "text",
            text: `총 ${input.images.length}장이다. 인덱스 순서대로 결과를 반환해라.`,
          },
          ...input.images.flatMap((image, index) => [
            {
              type: "text" as const,
              text: `image_index=${index}, image_key=${image.imageKey}`,
            },
            buildImagePart(image),
          ]),
        ],
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["items"],
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: [
                  "index",
                  "chartSource",
                  "sourceConfidence",
                  "timeframe",
                  "confidence",
                  "qualityLabel",
                  "qualityScore",
                  "visibleSymbol",
                  "visiblePrice",
                  "notes",
                ],
                properties: {
                  index: { type: "integer", minimum: 0, maximum: Math.max(0, input.images.length - 1) },
                  chartSource: { type: "string", enum: ["toss", "unsupported"] },
                  sourceConfidence: { type: "integer", minimum: 0, maximum: 100 },
                  timeframe: { type: "string", enum: ["1분봉", "10분봉", "unknown"] },
                  confidence: { type: "integer", minimum: 0, maximum: 100 },
                  qualityLabel: { type: "string", enum: ["good", "fair", "poor"] },
                  qualityScore: { type: "integer", minimum: 0, maximum: 100 },
                  visibleSymbol: { type: "string" },
                  visiblePrice: { type: "number", minimum: 0 },
                  notes: { type: "string" },
                },
              },
            },
          },
        },
      },
    );
  } catch (error) {
    return fallbackClassify(input.images).map((image) => ({
      ...image,
      classificationNotes: `Gemini 분류 실패로 fallback을 사용했습니다. ${
        error instanceof Error ? error.message.slice(0, 120) : ""
      }`.trim(),
    }));
  }

  const byIndex = new Map(response.items.map((item) => [item.index, item]));

  return input.images.map((image, index) => {
    const item = byIndex.get(index);
    const quality = fallbackQuality(image.fileSize);
    return {
      ...image,
      chartSource: item?.chartSource ?? "toss",
      sourceConfidence: item?.sourceConfidence ?? 18,
      timeframe: item?.timeframe ?? "unknown",
      classificationConfidence: item?.confidence ?? 20,
      qualityLabel: item?.qualityLabel ?? quality.qualityLabel,
      qualityScore: item?.qualityScore ?? quality.qualityScore,
      classificationNotes: item?.notes ?? "분류 결과가 비어 있어 unknown으로 대체했습니다.",
      visibleSymbol: item?.visibleSymbol ?? "",
      visiblePrice: item?.visiblePrice ?? 0,
    };
  });
}
