import { executeAnalysis, executeReferenceCase } from "./lib/analysis/run-analysis";
import { buildSequenceInsight, rankSimilarCases } from "./lib/analysis/patterns";
import type { DirectionLabel, FeatureSnapshot, ManualAnalysisInput, ReferenceCaseInput, SimilarCaseSummary } from "./lib/analysis/types";
import { ensure, handleError, json, parseIdFromPath, readJson } from "./lib/http";
import {
  getAnalysisDetail,
  getImageRecord,
  getReferenceCaseImageRecord,
  listAnalyses,
  listReferenceCases,
  listSimilarityCandidates,
  persistAnalysis,
  persistReferenceCase,
  saveOutcome,
  saveReferenceCaseOutcome,
} from "./lib/repository";

interface PresignRequest {
  contentType: string;
  filename: string;
}

interface AnalyzeRequest extends ManualAnalysisInput {
  imageKeys: string[];
}

interface ReferenceCaseRequest extends ReferenceCaseInput {}

interface OutcomeRequest {
  actualDirection: DirectionLabel;
  actionFit: boolean;
  memo?: string;
}

const SUPPORTED_UPLOAD_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function getEnvValue(env: Env, key: string): unknown {
  return (env as unknown as Record<string, unknown>)[key];
}

function requireString(value: unknown, fieldName: string): string {
  ensure(typeof value === "string" && value.trim().length > 0, 400, `${fieldName} 값이 필요합니다.`);
  return value.trim();
}

function requireNumber(value: unknown, fieldName: string): number {
  ensure(typeof value === "number" && Number.isFinite(value) && value >= 0, 400, `${fieldName} 값이 올바르지 않습니다.`);
  return value;
}

function optionalNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

function requireBoolean(value: unknown, fieldName: string): boolean {
  ensure(typeof value === "boolean", 400, `${fieldName} 값은 true/false 여야 합니다.`);
  return value;
}

function requireDirection(value: unknown): DirectionLabel {
  ensure(value === "상승 우세" || value === "하락 우세" || value === "중립", 400, "actualDirection 값이 올바르지 않습니다.");
  return value;
}

function requireTimeframe(value: unknown): "1분봉" | "10분봉" {
  ensure(value === "1분봉" || value === "10분봉", 400, "timeframe은 1분봉 또는 10분봉이어야 합니다.");
  return value;
}

function requireEnvString(env: Env, key: string): string {
  return requireString(getEnvValue(env, key), key);
}

function optionalEnvString(env: Env, key: string): string | undefined {
  const value = getEnvValue(env, key);
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

function normalizeSymbol(value: string): string {
  const normalized = value.trim().toUpperCase();
  ensure(/^[A-Z][A-Z0-9.-]{0,9}$/.test(normalized), 400, "미국 주식 티커 형식으로 입력해 주세요. 예: TSLA, NVDA");
  return normalized;
}

function sanitizeFilename(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").slice(-80);
}

function buildImageKey(filename: string): string {
  const safeFilename = sanitizeFilename(filename || "chart-image");
  return `uploads/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${safeFilename}`;
}

function normalizeAnalyzeRequest(body: AnalyzeRequest): AnalyzeRequest {
  ensure(Array.isArray(body.imageKeys) && body.imageKeys.length > 0, 400, "imageKeys 배열이 필요합니다.");
  const rawSymbol = typeof body.symbol === "string" ? body.symbol.trim() : "";

  return {
    imageKeys: body.imageKeys.map((key) => requireString(key, "imageKey")),
    symbol: rawSymbol ? normalizeSymbol(rawSymbol) : "",
    currentPrice: optionalNumber(body.currentPrice),
    floatShares: optionalNumber(body.floatShares),
    todayVolume: optionalNumber(body.todayVolume),
    recent5dVolume: optionalNumber(body.recent5dVolume),
    notes: typeof body.notes === "string" ? body.notes.trim() : "",
  };
}

function normalizeReferenceCaseRequest(body: ReferenceCaseRequest): ReferenceCaseInput {
  const rawSymbol = typeof body.symbol === "string" ? body.symbol.trim() : "";
  return {
    imageKey: requireString(body.imageKey, "imageKey"),
    symbol: rawSymbol ? normalizeSymbol(rawSymbol) : "",
    timeframe: requireTimeframe(body.timeframe),
    notes: typeof body.notes === "string" ? body.notes.trim() : "",
    tags: Array.isArray(body.tags)
      ? body.tags.map((item) => String(item).trim()).filter(Boolean).slice(0, 8)
      : [],
  };
}

function buildAnalyzeResponse(analysis: Awaited<ReturnType<typeof executeAnalysis>>) {
  const sequenceInsight = buildSequenceInsight({
    currentSnapshot: analysis.evaluated.featureSnapshot,
    similarCases: analysis.evaluated.similarCases,
  });

  return {
    analysisId: analysis.analysisId,
    overallAction: analysis.evaluated.overallAction,
    analysisStatus: analysis.evaluated.analysisStatus,
    analysisCompleteness: analysis.evaluated.analysisCompleteness,
    timeframeSummary: analysis.evaluated.timeframeSummary,
    direction: analysis.evaluated.direction,
    predictionHorizon: analysis.evaluated.predictionHorizon,
    actionLabel: analysis.evaluated.actionLabel,
    chartSource: analysis.evaluated.chartSource,
    shortTermGrade: analysis.evaluated.shortTermGrade,
    breakoutRetestGrade: analysis.evaluated.breakoutRetestGrade,
    closeUpGrade: analysis.evaluated.closeUpGrade,
    buyZonePrimary: analysis.evaluated.buyZonePrimary,
    buyZoneSecondary: analysis.evaluated.buyZoneSecondary,
    invalidation: analysis.evaluated.invalidation,
    evidence: analysis.evaluated.evidence,
    warnings: analysis.evaluated.warnings,
    todayTurnoverPct: analysis.evaluated.todayTurnoverPct,
    recent5dTurnoverPct: analysis.evaluated.recent5dTurnoverPct,
    supportLevels: analysis.evaluated.supportLevels,
    resistanceLevels: analysis.evaluated.resistanceLevels,
    overlayAnnotations: analysis.evaluated.overlayAnnotations,
    similarCases: analysis.evaluated.similarCases,
    sequenceInsight,
    selectedImages: analysis.selectedImages,
  };
}

function hydrateStoredAnalysisDetail(detail: Record<string, unknown>) {
  return {
    ...detail,
    sequenceInsight: buildSequenceInsight({
      currentSnapshot: (detail.featureSnapshot as FeatureSnapshot | undefined) ?? {
        chartSource: "toss",
        timeframes: [],
        timeRangeLabels: [],
        sessionBuckets: [],
        phaseLabels: [],
        trendDirections: [],
        setupTypes: [],
        volumeLabels: [],
        actionLabel: "비추천",
        direction: "중립",
        alignment: 0,
        todayTurnoverPct: 0,
        recent5dTurnoverPct: 0,
        shortTermScore: 0,
        breakoutRetestScore: 0,
        closeUpScore: 0,
        supportLevels: [],
        resistanceLevels: [],
      },
      similarCases: Array.isArray(detail.similarCases) ? (detail.similarCases as SimilarCaseSummary[]) : [],
    }),
  };
}

const worker: ExportedHandler<Env> = {
  async fetch(request, env): Promise<Response> {
    try {
      const url = new URL(request.url);

      if (request.method === "GET" && url.pathname === "/api/health") {
        return json({ status: "ok" });
      }

      if (request.method === "POST" && url.pathname === "/api/uploads/presign") {
        const body = await readJson<PresignRequest>(request);
        const contentType = requireString(body.contentType, "contentType");
        const filename = requireString(body.filename, "filename");
        ensure(SUPPORTED_UPLOAD_TYPES.has(contentType), 400, "지원하는 이미지 형식은 JPG, PNG, WEBP 입니다.");

        return json({
          imageKey: buildImageKey(filename),
          uploadUrl: "",
          headers: {
            "Content-Type": contentType,
          },
        });
      }

      if (request.method === "POST" && url.pathname === "/api/uploads") {
        const formData = await request.formData();
        const file = formData.get("file");
        ensure(file instanceof File, 400, "업로드할 파일이 필요합니다.");
        ensure(SUPPORTED_UPLOAD_TYPES.has(file.type), 400, "지원하는 이미지 형식은 JPG, PNG, WEBP 입니다.");

        const imageKey = buildImageKey(file.name);
        await env.CHART_UPLOADS.put(imageKey, await file.arrayBuffer(), {
          httpMetadata: {
            contentType: file.type,
          },
        });

        return json({
          imageKey,
          contentType: file.type,
          filename: file.name,
        });
      }

      if (request.method === "POST" && url.pathname === "/api/uploads/raw") {
        const filename = requireString(request.headers.get("x-file-name"), "x-file-name");
        const contentType = requireString(request.headers.get("content-type"), "content-type");
        ensure(SUPPORTED_UPLOAD_TYPES.has(contentType), 400, "지원하는 이미지 형식은 JPG, PNG, WEBP 입니다.");

        const body = await request.arrayBuffer();
        ensure(body.byteLength > 0, 400, "업로드할 파일 본문이 비어 있습니다.");

        const imageKey = buildImageKey(filename);
        await env.CHART_UPLOADS.put(imageKey, body, {
          httpMetadata: {
            contentType,
          },
        });

        return json({
          imageKey,
          contentType,
          filename,
        });
      }

      if (request.method === "POST" && url.pathname === "/api/analyze") {
        const body = normalizeAnalyzeRequest(await readJson<AnalyzeRequest>(request));
        const analysis = await executeAnalysis({
          manualInput: body,
          imageKeys: body.imageKeys,
          bucket: env.CHART_UPLOADS,
          apiKey: optionalEnvString(env, "GEMINI_API_KEY"),
          model: optionalEnvString(env, "GEMINI_MODEL") ?? "gemini-2.5-flash-lite",
          embeddingModel: optionalEnvString(env, "GEMINI_EMBEDDING_MODEL"),
        });

        const similarCases = rankSimilarCases({
          currentSnapshot: analysis.evaluated.featureSnapshot,
          currentFeatureVector: analysis.evaluated.featureVector,
          currentEmbedding: analysis.evaluated.embedding,
          candidates: await listSimilarityCandidates(env.DB),
          limit: 8,
        });

        const hydratedAnalysis = {
          ...analysis,
          evaluated: {
            ...analysis.evaluated,
            similarCases,
          },
        };

        await persistAnalysis(env.DB, hydratedAnalysis);
        console.log(
          JSON.stringify({
            event: "analysis_saved",
            analysisId: hydratedAnalysis.analysisId,
            symbol: body.symbol || "chart-only",
            status: hydratedAnalysis.evaluated.analysisStatus,
            action: hydratedAnalysis.evaluated.actionLabel,
          }),
        );

        return json(buildAnalyzeResponse(hydratedAnalysis));
      }

      if (request.method === "GET" && url.pathname === "/api/analyses") {
        return json({ items: await listAnalyses(env.DB) });
      }

      if (request.method === "GET" && url.pathname === "/api/reference-cases") {
        return json({ items: await listReferenceCases(env.DB) });
      }

      if (request.method === "POST" && url.pathname === "/api/reference-cases") {
        const body = normalizeReferenceCaseRequest(await readJson<ReferenceCaseRequest>(request));
        const referenceCase = await executeReferenceCase({
          referenceInput: body,
          bucket: env.CHART_UPLOADS,
          apiKey: optionalEnvString(env, "GEMINI_API_KEY"),
          model: optionalEnvString(env, "GEMINI_MODEL") ?? "gemini-2.5-flash-lite",
          embeddingModel: optionalEnvString(env, "GEMINI_EMBEDDING_MODEL"),
        });
        const referenceCaseId = await persistReferenceCase(env.DB, referenceCase);

        return json({
          referenceCaseId,
          parseStatus: referenceCaseId === referenceCase.id ? referenceCase.parseStatus : "duplicate",
          previewUrl: `/api/reference-cases/${referenceCaseId}/preview`,
        });
      }

      const analysisId = parseIdFromPath(url.pathname, /^\/api\/analyses\/([^/]+)$/);
      if (request.method === "GET" && analysisId) {
        return json(hydrateStoredAnalysisDetail(await getAnalysisDetail(env.DB, analysisId)));
      }

      const outcomeId = parseIdFromPath(url.pathname, /^\/api\/analyses\/([^/]+)\/outcome$/);
      if (request.method === "POST" && outcomeId) {
        const body = await readJson<OutcomeRequest>(request);
        await saveOutcome(env.DB, outcomeId, {
          actualDirection: requireDirection(body.actualDirection),
          actionFit: requireBoolean(body.actionFit, "actionFit"),
          memo: typeof body.memo === "string" ? body.memo.trim() : "",
          horizonMinutes: 30,
        });
        return json({ ok: true });
      }

      const referenceOutcomeId = parseIdFromPath(url.pathname, /^\/api\/reference-cases\/([^/]+)\/outcome$/);
      if (request.method === "POST" && referenceOutcomeId) {
        const body = await readJson<OutcomeRequest>(request);
        await saveReferenceCaseOutcome(env.DB, referenceOutcomeId, {
          actualDirection: requireDirection(body.actualDirection),
          actionFit: requireBoolean(body.actionFit, "actionFit"),
          memo: typeof body.memo === "string" ? body.memo.trim() : "",
        });
        return json({ ok: true });
      }

      const imageId = parseIdFromPath(url.pathname, /^\/api\/images\/([^/]+)$/);
      if (request.method === "GET" && imageId) {
        const image = await getImageRecord(env.DB, imageId);
        const object = await env.CHART_UPLOADS.get(image.imageKey);
        ensure(object, 404, "R2에서 이미지를 찾지 못했습니다.");

        const headers = new Headers();
        headers.set("content-type", image.contentType);
        headers.set("cache-control", "private, no-store");
        return new Response(object.body, { headers });
      }

      const referenceImageId = parseIdFromPath(url.pathname, /^\/api\/reference-cases\/([^/]+)\/preview$/);
      if (request.method === "GET" && referenceImageId) {
        const image = await getReferenceCaseImageRecord(env.DB, referenceImageId);
        const object = await env.CHART_UPLOADS.get(image.imageKey);
        ensure(object, 404, "R2에서 reference case 이미지를 찾지 못했습니다.");

        const headers = new Headers();
        headers.set("content-type", image.contentType);
        headers.set("cache-control", "private, no-store");
        return new Response(object.body, { headers });
      }

      if (request.method === "GET") {
        return env.ASSETS.fetch(request);
      }

      return json({ error: { message: "지원하지 않는 경로입니다." } }, { status: 404 });
    } catch (error) {
      console.error(error);
      return handleError(error);
    }
  },
};

export default worker;
