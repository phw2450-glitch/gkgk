import { HttpError } from "../http";
import { arrayBufferToBase64, requestTextEmbedding } from "../gemini";

import { classifyImages } from "./classify";
import { buildFeatureSummary, buildOverlayAnnotations } from "./patterns";
import { evaluateAnalysis } from "./rules";
import type {
  ClassifiedImage,
  ManualAnalysisInput,
  PersistableAnalysis,
  PersistableFeatureRow,
  PersistableImageRow,
  PersistableReferenceCase,
  ReferenceCaseInput,
  SelectedImageSummary,
  UploadedImageAsset,
} from "./types";
import { analyzeSelectedCharts } from "./vision";

function normalizeDetectedSymbol(value: string | undefined): string {
  if (!value) {
    return "";
  }

  const normalized = value.trim().toUpperCase().replace(/[^A-Z0-9.-]/g, "");
  return /^[A-Z][A-Z0-9.-]{0,9}$/.test(normalized) ? normalized : "";
}

function buildUnknownReferenceSymbol(seed: string): string {
  const normalized = seed.replace(/[^a-fA-F0-9]/g, "").toUpperCase();
  return `UNK${normalized.slice(0, 5).padEnd(5, "0")}`;
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const bytes = new Uint8Array(digest);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function loadImageAssets(bucket: R2Bucket, imageKeys: string[]): Promise<UploadedImageAsset[]> {
  const assets: UploadedImageAsset[] = [];

  for (const imageKey of imageKeys) {
    const object = await bucket.get(imageKey);
    if (!object) {
      throw new HttpError(404, `업로드 이미지를 찾을 수 없습니다: ${imageKey}`);
    }

    const buffer = await object.arrayBuffer();
    const contentType = object.httpMetadata?.contentType ?? "image/jpeg";
    const fileSize = buffer.byteLength;

    assets.push({
      imageKey,
      contentType,
      fileSize,
      sha256: await sha256Hex(buffer),
      base64Data: arrayBufferToBase64(buffer),
    });
  }

  return assets;
}

function markDuplicates(images: ClassifiedImage[]): ClassifiedImage[] {
  const seen = new Map<string, string>();

  return images.map((image) => {
    const firstKey = seen.get(image.sha256);
    if (firstKey) {
      return {
        ...image,
        duplicateOfKey: firstKey,
      };
    }

    seen.set(image.sha256, image.imageKey);
    return image;
  });
}

function assertSupportedSource(images: ClassifiedImage[]): void {
  const unsupported = images.filter((image) => !image.duplicateOfKey && image.chartSource !== "toss");
  if (unsupported.length) {
    throw new HttpError(400, "토스증권 스크린샷만 지원합니다.", {
      unsupportedImages: unsupported.map((image) => ({
        imageKey: image.imageKey,
        notes: image.classificationNotes,
      })),
    });
  }
}

function selectRepresentatives(images: ClassifiedImage[]): Array<ClassifiedImage & { timeframe: "1분봉" | "10분봉" }> {
  const uniqueImages = images.filter((image) => !image.duplicateOfKey);
  const timeframes: Array<"1분봉" | "10분봉"> = ["1분봉", "10분봉"];

  return timeframes
    .map((timeframe) => {
      const matches = uniqueImages
        .filter((image): image is ClassifiedImage & { timeframe: "1분봉" | "10분봉" } => image.timeframe === timeframe)
        .sort((left, right) => {
          const leftScore = left.qualityScore + left.classificationConfidence + left.sourceConfidence + left.fileSize / 50_000;
          const rightScore =
            right.qualityScore + right.classificationConfidence + right.sourceConfidence + right.fileSize / 50_000;
          return rightScore - leftScore;
        });

      return matches[0] ?? null;
    })
    .filter((image): image is ClassifiedImage & { timeframe: "1분봉" | "10분봉" } => Boolean(image));
}

function buildSelectedSummaries(imageRows: PersistableImageRow[]): SelectedImageSummary[] {
  return imageRows
    .filter((row) => row.isSelected)
    .map((row) => ({
      imageId: row.id,
      imageKey: row.imageKey,
      timeframe: row.timeframe,
      chartSource: row.chartSource,
      qualityLabel: row.qualityLabel,
      qualityScore: row.qualityScore,
      classificationConfidence: row.classificationConfidence,
      previewUrl: `/api/images/${row.id}`,
    }));
}

async function createEmbedding(input: {
  apiKey?: string;
  model?: string;
  summary: string;
  fallback: number[];
}): Promise<number[]> {
  if (!input.apiKey || !input.model) {
    return input.fallback;
  }

  try {
    const embedding = await requestTextEmbedding(input.apiKey, input.model, input.summary);
    return embedding.length ? embedding : input.fallback;
  } catch {
    return input.fallback;
  }
}

export async function executeAnalysis(input: {
  manualInput: ManualAnalysisInput;
  imageKeys: string[];
  bucket: R2Bucket;
  apiKey?: string;
  model: string;
  embeddingModel?: string;
}): Promise<PersistableAnalysis> {
  if (!input.imageKeys.length) {
    throw new HttpError(400, "최소 한 장 이상의 이미지가 필요합니다.");
  }

  const analysisId = crypto.randomUUID();
  const loadedAssets = await loadImageAssets(input.bucket, input.imageKeys);
  const classified = markDuplicates(
    await classifyImages({
      apiKey: input.apiKey,
      model: input.model,
      images: loadedAssets,
    }),
  );
  assertSupportedSource(classified);

  const selectedImages = selectRepresentatives(classified);
  const detailed = await analyzeSelectedCharts({
    apiKey: input.apiKey,
    model: input.model,
    manualInput: input.manualInput,
    selectedImages,
  });
  const evaluated = evaluateAnalysis({
    manualInput: input.manualInput,
    classifiedImages: classified,
    detailedAnalysis: detailed,
  });

  const imageRows: PersistableImageRow[] = classified.map((image) => {
    const id = crypto.randomUUID();
    const isSelected = selectedImages.some((selected) => selected.imageKey === image.imageKey);
    return {
      id,
      analysisId,
      imageKey: image.imageKey,
      sha256: image.sha256,
      contentType: image.contentType,
      fileSize: image.fileSize,
      timeframe: image.timeframe,
      chartSource: image.chartSource,
      sourceConfidence: image.sourceConfidence,
      qualityLabel: image.qualityLabel,
      qualityScore: image.qualityScore,
      classificationConfidence: image.classificationConfidence,
      duplicateOfKey: image.duplicateOfKey,
      isSelected,
      classificationNotes: image.classificationNotes,
    };
  });

  const selectedSummaries = buildSelectedSummaries(imageRows);
  const overlayAnnotations = buildOverlayAnnotations({
    currentPrice: evaluated.referencePrice,
    predictionHorizon: evaluated.predictionHorizon,
    direction: evaluated.direction,
    actionLabel: evaluated.actionLabel,
    buyZonePrimary: evaluated.buyZonePrimary,
    buyZoneSecondary: evaluated.buyZoneSecondary,
    invalidation: evaluated.invalidation,
    supportLevels: evaluated.supportLevels,
    resistanceLevels: evaluated.resistanceLevels,
    selectedImages: selectedSummaries.filter(
      (image): image is SelectedImageSummary & { timeframe: "1분봉" | "10분봉" } =>
        image.timeframe === "1분봉" || image.timeframe === "10분봉",
    ),
    observations: detailed.observations,
  });

  const featureSummary = buildFeatureSummary(evaluated.featureSnapshot);
  const embedding = await createEmbedding({
    apiKey: input.apiKey,
    model: input.embeddingModel,
    summary: featureSummary,
    fallback: evaluated.featureVector,
  });

  const featureRows: PersistableFeatureRow[] = [
    {
      id: crypto.randomUUID(),
      analysisId,
      timeframe: "all",
      featureKind: "detailed-analysis",
      featureJson: JSON.stringify(detailed),
    },
    ...detailed.observations.map((observation) => ({
      id: crypto.randomUUID(),
      analysisId,
      timeframe: observation.timeframe,
      featureKind: "timeframe-observation",
      featureJson: JSON.stringify(observation),
    })),
  ];

  return {
    analysisId,
    manualInput: input.manualInput,
    evaluated: {
      ...evaluated,
      overlayAnnotations,
      embedding,
    },
    selectedImages: selectedSummaries,
    imageRows,
    featureRows,
    visionModel: input.apiKey ? input.model : `${input.model}-fallback`,
  };
}

export async function executeReferenceCase(input: {
  referenceInput: ReferenceCaseInput;
  bucket: R2Bucket;
  apiKey?: string;
  model: string;
  embeddingModel?: string;
}): Promise<PersistableReferenceCase> {
  const [loadedAsset] = await loadImageAssets(input.bucket, [input.referenceInput.imageKey]);
  const [classified] = await classifyImages({
    apiKey: input.apiKey,
    model: input.model,
    images: [loadedAsset],
  });
  if (!classified) {
    throw new HttpError(400, "reference case 이미지를 읽지 못했습니다.");
  }

  assertSupportedSource([classified]);
  const resolvedSymbol =
    normalizeDetectedSymbol(input.referenceInput.symbol) ||
    normalizeDetectedSymbol(classified.visibleSymbol) ||
    buildUnknownReferenceSymbol(classified.sha256);

  const parsedTimeframe = classified.timeframe === "unknown" ? input.referenceInput.timeframe : classified.timeframe;
  const normalizedImage: ClassifiedImage & { timeframe: "1분봉" | "10분봉" } = {
    ...classified,
    timeframe: parsedTimeframe === "10분봉" ? "10분봉" : "1분봉",
  };
  const manualInput: ManualAnalysisInput = {
    symbol: resolvedSymbol,
    currentPrice: classified.visiblePrice > 0 ? classified.visiblePrice : 1,
    floatShares: 0,
    todayVolume: 0,
    recent5dVolume: 0,
    notes: input.referenceInput.notes,
  };

  const detailed = await analyzeSelectedCharts({
    apiKey: input.apiKey,
    model: input.model,
    manualInput,
    selectedImages: [normalizedImage],
  });
  const evaluated = evaluateAnalysis({
    manualInput,
    classifiedImages: [normalizedImage],
    detailedAnalysis: detailed,
  });
  const featureSummary = buildFeatureSummary(evaluated.featureSnapshot);
  const embedding = await createEmbedding({
    apiKey: input.apiKey,
    model: input.embeddingModel,
    summary: featureSummary,
    fallback: evaluated.featureVector,
  });

  const id = crypto.randomUUID();

  return {
    id,
    symbol: resolvedSymbol,
    timeframe: input.referenceInput.timeframe,
    imageKey: normalizedImage.imageKey,
    sha256: normalizedImage.sha256,
    contentType: normalizedImage.contentType,
    fileSize: normalizedImage.fileSize,
    chartSource: normalizedImage.chartSource,
    qualityLabel: normalizedImage.qualityLabel,
    qualityScore: normalizedImage.qualityScore,
    classificationConfidence: normalizedImage.classificationConfidence,
    sourceConfidence: normalizedImage.sourceConfidence,
    notes: input.referenceInput.notes,
    tags: input.referenceInput.tags,
    featureSnapshot: evaluated.featureSnapshot,
    featureVector: evaluated.featureVector,
    embedding,
    knownOutcome: {
      direction: null,
      actionFit: null,
      reviewMemo: "",
    },
    previewUrl: `/api/reference-cases/${id}/preview`,
    parseStatus:
      classified.timeframe === "unknown"
        ? "timeframe-unconfirmed"
        : classified.timeframe === input.referenceInput.timeframe
          ? "ready"
          : "timeframe-overridden-to-request",
  };
}
