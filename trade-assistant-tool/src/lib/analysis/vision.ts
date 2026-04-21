import { buildImagePart, requestStructuredOutput } from "../gemini";

import type { DetailedVisionAnalysis, ManualAnalysisInput, TimeframeObservation, UploadedImageAsset } from "./types";

interface VisionResponse {
  observations: TimeframeObservation[];
  crossTimeframeAlignment: number;
  overallNotes: string[];
}

function detectFallbackTimeRange(notes: string): string {
  const match = notes.match(/(\d{1,2}(?::\d{2})?)\s*[~-]\s*(\d{1,2}(?::\d{2})?)/);
  if (!match) {
    return "시간 미상";
  }
  return `${match[1]}~${match[2]}`;
}

function detectFallbackSessionBucket(notes: string): TimeframeObservation["sessionBucket"] {
  if (/(프리|premarket|pre-market|장전)/i.test(notes)) {
    return /(초반|5|6)/.test(notes) ? "프리마켓 초반" : "프리마켓 중반";
  }
  if (/(장초|open|시초)/i.test(notes)) {
    return "정규장 초반";
  }
  if (/(장중|midday|중반)/i.test(notes)) {
    return "정규장 중반";
  }
  if (/(후반|마감|late)/i.test(notes)) {
    return "정규장 후반";
  }
  if (/(애프터|after|장후)/i.test(notes)) {
    return "애프터마켓";
  }
  return "불명";
}

function detectFallbackPhase(notes: string, setupType: TimeframeObservation["setupType"]): TimeframeObservation["phaseLabel"] {
  if (/(급등|시동|출발)/.test(notes)) return "급등 시작";
  if (/(확장|연장|추세)/.test(notes)) return "상승 확장";
  if (/(횡보|박스|정체)/.test(notes)) return "횡보";
  if (/(눌림|pullback)/i.test(notes) || setupType === "눌림") return "눌림";
  if (/(재돌파|재상승|다시)/.test(notes)) return "재돌파 시도";
  if (/(이탈|실패|무너짐)/.test(notes)) return "실패/이탈";
  if (/(바닥|반전)/.test(notes) || setupType === "바닥형성") return "바닥형성";
  return "불명";
}

function buildFallbackObservation(
  image: UploadedImageAsset,
  timeframe: "1분봉" | "10분봉",
  manualInput: ManualAnalysisInput,
): TimeframeObservation {
  const notes = manualInput.notes || "";
  const turnover = manualInput.floatShares > 0 ? (manualInput.todayVolume / manualInput.floatShares) * 100 : 0;
  const bullishScore = Math.max(35, Math.min(80, Math.round(40 + turnover * 1.4)));
  const basePrice = manualInput.currentPrice > 0 ? manualInput.currentPrice : 1;
  const setupType = manualInput.notes.includes("눌림")
    ? "눌림"
    : manualInput.notes.includes("돌파")
      ? "돌파"
      : turnover >= 18
        ? "과열"
        : "혼합";

  return {
    index: 0,
    timeframe,
    visibleSymbol: "",
    visiblePrice: 0,
    visibleTimeRange: detectFallbackTimeRange(notes),
    sessionBucket: detectFallbackSessionBucket(notes),
    phaseLabel: detectFallbackPhase(notes, setupType),
    trendDirection: bullishScore >= 65 ? "상승" : "중립",
    setupType,
    volumeExpansion: turnover >= 12 ? "강함" : turnover >= 5 ? "보통" : "약함",
    fastMaPosition: bullishScore >= 60 ? "상단" : "근접",
    midMaPosition: bullishScore >= 55 ? "상단" : "근접",
    fastMaSlope: bullishScore >= 62 ? "상승" : "평탄",
    midMaSlope: bullishScore >= 58 ? "상승" : "평탄",
    pullbackQuality: Math.max(30, bullishScore - 8),
    breakoutReadiness: Math.max(30, bullishScore),
    closeStrength: Math.max(35, bullishScore - 4),
    patternHoldScore: Math.max(30, bullishScore - 2),
    supportCandidates: [basePrice * 0.985, basePrice * 0.962].map((value) => roundPrice(value)),
    resistanceCandidates: [basePrice * 1.018, basePrice * 1.043].map((value) => roundPrice(value)),
    riskFlags: image.fileSize < 150_000 ? ["이미지 해상도가 낮아 정밀 판독에 한계가 있습니다."] : [],
    evidence: ["Gemini 비전이 비활성화되어 시간대 메모와 차트 구조 중심 fallback 분석을 사용했습니다."],
  };
}

function roundPrice(value: number): number {
  return Number(value.toFixed(value < 100 ? 3 : value < 1000 ? 2 : 0));
}

export async function analyzeSelectedCharts(input: {
  apiKey?: string;
  model: string;
  manualInput: ManualAnalysisInput;
  selectedImages: Array<UploadedImageAsset & { timeframe: "1분봉" | "10분봉" }>;
}): Promise<DetailedVisionAnalysis> {
  if (!input.selectedImages.length) {
    return {
      observations: [],
      crossTimeframeAlignment: 0,
      overallNotes: ["선택된 대표 이미지가 없어 비전 분석을 수행하지 못했습니다."],
    };
  }

  if (!input.apiKey) {
    return {
      observations: input.selectedImages.map((image) => buildFallbackObservation(image, image.timeframe, input.manualInput)),
      crossTimeframeAlignment: 50,
      overallNotes: ["GEMINI_API_KEY가 없어 fallback 분석을 사용했습니다."],
    };
  }

  const response = await requestStructuredOutput<VisionResponse>(
    { apiKey: input.apiKey, model: input.model },
    {
      instruction:
        "너는 급등주 스크린샷 분석 보조자다. 보이는 차트 요소만 근거로 판단하고, 보이지 않거나 확실하지 않은 값은 보수적으로 답해라. 각 이미지에서 x축 시간 표기와 차트 위치를 읽어 visibleTimeRange와 sessionBucket을 추정하고, 지금 단계가 급등 시작/상승 확장/횡보/눌림/재돌파 시도/실패·이탈 중 어디에 가까운지 phaseLabel로 정리해라. 이동평균선 정렬, 눌림/돌파/과열 여부, 거래량 확대, 지지/저항 후보를 구조화해라. supportCandidates와 resistanceCandidates는 읽을 수 있는 가격 눈금 또는 캔들 구조 기준으로 최대 3개만 제시한다. 보이지 않으면 빈 배열로 둔다.",
      parts: [
        {
          type: "text",
          text: `수동 입력 힌트: 종목=${input.manualInput.symbol || "없음"}, 현재가=${input.manualInput.currentPrice || 0}, 유통주식수=${input.manualInput.floatShares || 0}, 당일거래량=${input.manualInput.todayVolume || 0}, 최근5일거래량=${input.manualInput.recent5dVolume || 0}, 메모=${input.manualInput.notes || "없음"}.
1분봉과 10분봉 대표 이미지들의 구조를 분석해라.`,
        },
        ...input.selectedImages.flatMap((image, index) => [
          {
            type: "text" as const,
            text: `selected_index=${index}, expected_timeframe=${image.timeframe}, image_key=${image.imageKey}`,
          },
          buildImagePart(image),
        ]),
      ],
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["observations", "crossTimeframeAlignment", "overallNotes"],
        properties: {
          observations: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: [
                "index",
                "timeframe",
                "visibleSymbol",
                "visiblePrice",
                "visibleTimeRange",
                "sessionBucket",
                "phaseLabel",
                "trendDirection",
                "setupType",
                "volumeExpansion",
                "fastMaPosition",
                "midMaPosition",
                "fastMaSlope",
                "midMaSlope",
                "pullbackQuality",
                "breakoutReadiness",
                "closeStrength",
                "patternHoldScore",
                "supportCandidates",
                "resistanceCandidates",
                "riskFlags",
                "evidence",
              ],
              properties: {
                index: { type: "integer", minimum: 0, maximum: Math.max(0, input.selectedImages.length - 1) },
                timeframe: { type: "string", enum: ["1분봉", "10분봉"] },
                visibleSymbol: { type: "string" },
                visiblePrice: { type: "number", minimum: 0 },
                visibleTimeRange: { type: "string" },
                sessionBucket: {
                  type: "string",
                  enum: ["프리마켓 초반", "프리마켓 중반", "정규장 초반", "정규장 중반", "정규장 후반", "애프터마켓", "불명"],
                },
                phaseLabel: {
                  type: "string",
                  enum: ["급등 시작", "상승 확장", "횡보", "눌림", "재돌파 시도", "실패/이탈", "바닥형성", "불명"],
                },
                trendDirection: { type: "string", enum: ["강한상승", "상승", "중립", "하락"] },
                setupType: { type: "string", enum: ["눌림", "돌파", "과열", "바닥형성", "혼합"] },
                volumeExpansion: { type: "string", enum: ["강함", "보통", "약함", "불명"] },
                fastMaPosition: { type: "string", enum: ["상단", "하단", "근접", "불명"] },
                midMaPosition: { type: "string", enum: ["상단", "하단", "근접", "불명"] },
                fastMaSlope: { type: "string", enum: ["상승", "평탄", "하락", "불명"] },
                midMaSlope: { type: "string", enum: ["상승", "평탄", "하락", "불명"] },
                pullbackQuality: { type: "integer", minimum: 0, maximum: 100 },
                breakoutReadiness: { type: "integer", minimum: 0, maximum: 100 },
                closeStrength: { type: "integer", minimum: 0, maximum: 100 },
                patternHoldScore: { type: "integer", minimum: 0, maximum: 100 },
                supportCandidates: {
                  type: "array",
                  items: { type: "number", minimum: 0 },
                },
                resistanceCandidates: {
                  type: "array",
                  items: { type: "number", minimum: 0 },
                },
                riskFlags: {
                  type: "array",
                  items: { type: "string" },
                },
                evidence: {
                  type: "array",
                  items: { type: "string" },
                },
              },
            },
          },
          crossTimeframeAlignment: { type: "integer", minimum: 0, maximum: 100 },
          overallNotes: {
            type: "array",
            items: { type: "string" },
          },
        },
      },
    },
  );

  return response;
}
