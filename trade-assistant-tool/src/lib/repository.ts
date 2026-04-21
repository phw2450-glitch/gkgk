import { HttpError } from "./http";

import type { SimilarityCandidateRecord } from "./analysis/patterns";
import type {
  DirectionLabel,
  FeatureSnapshot,
  KnownOutcome,
  PersistableAnalysis,
  PersistableReferenceCase,
} from "./analysis/types";

function parseJsonField<T>(value: string | null | undefined, fallback: T): T {
  if (!value) {
    return fallback;
  }
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function parseKnownOutcome(row: Record<string, unknown>): KnownOutcome {
  return {
    direction: (row.actual_direction as DirectionLabel | null | undefined) ?? null,
    actionFit: row.action_fit === null || row.action_fit === undefined ? null : Boolean(row.action_fit),
    reviewMemo: String(row.memo ?? row.review_memo ?? ""),
    recordedAt: typeof row.updated_at === "string" ? row.updated_at : typeof row.created_at === "string" ? row.created_at : undefined,
  };
}

export async function persistAnalysis(db: D1Database, analysis: PersistableAnalysis): Promise<void> {
  const { analysisId, manualInput, evaluated, selectedImages, imageRows, featureRows, visionModel } = analysis;

  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO analysis_runs (
          id, symbol, current_price, float_shares, today_volume, recent_5d_volume,
          today_turnover_pct, recent_5d_turnover_pct, analysis_status, analysis_completeness,
          timeframe_summary, overall_action, direction, prediction_horizon, action_label,
          chart_source, short_term_grade, short_term_score, breakout_retest_grade,
          breakout_retest_score, close_up_grade, close_up_score, buy_zone_primary,
          buy_zone_secondary, invalidation, evidence_json, warnings_json, selected_images_json,
          overlay_annotations_json, similar_cases_json, feature_snapshot_json, feature_vector_json,
          embedding_json, notes, vision_model
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` ,
      )
      .bind(
        analysisId,
        manualInput.symbol,
        manualInput.currentPrice,
        manualInput.floatShares,
        manualInput.todayVolume,
        manualInput.recent5dVolume,
        evaluated.todayTurnoverPct,
        evaluated.recent5dTurnoverPct,
        evaluated.analysisStatus,
        evaluated.analysisCompleteness,
        evaluated.timeframeSummary,
        evaluated.overallAction,
        evaluated.direction,
        evaluated.predictionHorizon,
        evaluated.actionLabel,
        evaluated.chartSource,
        evaluated.shortTermGrade,
        evaluated.shortTermScore,
        evaluated.breakoutRetestGrade,
        evaluated.breakoutRetestScore,
        evaluated.closeUpGrade,
        evaluated.closeUpScore,
        evaluated.buyZonePrimary,
        evaluated.buyZoneSecondary,
        evaluated.invalidation,
        JSON.stringify(evaluated.evidence),
        JSON.stringify(evaluated.warnings),
        JSON.stringify(selectedImages),
        JSON.stringify(evaluated.overlayAnnotations),
        JSON.stringify(evaluated.similarCases),
        JSON.stringify(evaluated.featureSnapshot),
        JSON.stringify(evaluated.featureVector),
        JSON.stringify(evaluated.embedding),
        manualInput.notes,
        visionModel,
      ),
  ];

  for (const row of imageRows) {
    statements.push(
      db
        .prepare(
          `INSERT INTO analysis_images (
            id, analysis_id, image_key, sha256, content_type, file_size, timeframe,
            chart_source, source_confidence, quality_label, quality_score, classification_confidence,
            duplicate_of_key, is_selected, classification_notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` ,
        )
        .bind(
          row.id,
          row.analysisId,
          row.imageKey,
          row.sha256,
          row.contentType,
          row.fileSize,
          row.timeframe,
          row.chartSource,
          row.sourceConfidence,
          row.qualityLabel,
          row.qualityScore,
          row.classificationConfidence,
          row.duplicateOfKey ?? null,
          row.isSelected ? 1 : 0,
          row.classificationNotes,
        ),
    );
  }

  for (const row of featureRows) {
    statements.push(
      db
        .prepare(
          `INSERT INTO analysis_features (
            id, analysis_id, timeframe, feature_kind, feature_json
          ) VALUES (?, ?, ?, ?, ?)` ,
        )
        .bind(row.id, row.analysisId, row.timeframe, row.featureKind, row.featureJson),
    );
  }

  await db.batch(statements);
}

export async function listAnalyses(db: D1Database): Promise<unknown[]> {
  const result = await db
    .prepare(
      `SELECT
        runs.id,
        runs.symbol,
        runs.overall_action,
        runs.analysis_status,
        runs.analysis_completeness,
        runs.direction,
        runs.action_label,
        runs.short_term_grade,
        runs.breakout_retest_grade,
        runs.close_up_grade,
        runs.timeframe_summary,
        runs.created_at,
        outcomes.actual_direction,
        outcomes.action_fit
      FROM analysis_runs AS runs
      LEFT JOIN analysis_outcomes AS outcomes ON outcomes.analysis_id = runs.id
      ORDER BY runs.created_at DESC
      LIMIT 50` ,
    )
    .all<Record<string, unknown>>();

  return result.results ?? [];
}

export async function getAnalysisDetail(db: D1Database, analysisId: string): Promise<Record<string, unknown>> {
  const run = await db.prepare("SELECT * FROM analysis_runs WHERE id = ?").bind(analysisId).first<Record<string, string>>();
  if (!run) {
    throw new HttpError(404, "분석 기록을 찾지 못했습니다.");
  }

  const images = await db
    .prepare(
      `SELECT
        id, image_key, timeframe, chart_source, source_confidence, quality_label, quality_score,
        classification_confidence, duplicate_of_key, is_selected, classification_notes, created_at
      FROM analysis_images
      WHERE analysis_id = ?
      ORDER BY is_selected DESC, created_at ASC` ,
    )
    .bind(analysisId)
    .all<Record<string, unknown>>();

  const features = await db
    .prepare(
      `SELECT timeframe, feature_kind, feature_json, created_at
      FROM analysis_features
      WHERE analysis_id = ?
      ORDER BY created_at ASC` ,
    )
    .bind(analysisId)
    .all<Record<string, string>>();

  const outcome = await db
    .prepare(
      `SELECT short_term_hit, breakout_hit, close_up_hit, actual_direction, action_fit, horizon_minutes, memo, created_at, updated_at
      FROM analysis_outcomes
      WHERE analysis_id = ?` ,
    )
    .bind(analysisId)
    .first<Record<string, unknown>>();

  return {
    id: run.id,
    symbol: run.symbol,
    currentPrice: Number(run.current_price),
    floatShares: Number(run.float_shares),
    todayVolume: Number(run.today_volume),
    recent5dVolume: Number(run.recent_5d_volume),
    todayTurnoverPct: Number(run.today_turnover_pct),
    recent5dTurnoverPct: Number(run.recent_5d_turnover_pct),
    analysisStatus: run.analysis_status,
    analysisCompleteness: run.analysis_completeness,
    timeframeSummary: run.timeframe_summary,
    overallAction: run.overall_action,
    direction: run.direction,
    predictionHorizon: run.prediction_horizon,
    actionLabel: run.action_label,
    chartSource: run.chart_source,
    shortTermGrade: run.short_term_grade,
    shortTermScore: Number(run.short_term_score),
    breakoutRetestGrade: run.breakout_retest_grade,
    breakoutRetestScore: Number(run.breakout_retest_score),
    closeUpGrade: run.close_up_grade,
    closeUpScore: Number(run.close_up_score),
    buyZonePrimary: run.buy_zone_primary,
    buyZoneSecondary: run.buy_zone_secondary,
    invalidation: run.invalidation,
    evidence: parseJsonField<string[]>(run.evidence_json, []),
    warnings: parseJsonField<string[]>(run.warnings_json, []),
    selectedImages: parseJsonField<unknown[]>(run.selected_images_json, []),
    overlayAnnotations: parseJsonField<unknown[]>(run.overlay_annotations_json, []),
    similarCases: parseJsonField<unknown[]>(run.similar_cases_json, []),
    featureSnapshot: parseJsonField<FeatureSnapshot>(run.feature_snapshot_json, {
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
    }),
    featureVector: parseJsonField<number[]>(run.feature_vector_json, []),
    embedding: parseJsonField<number[]>(run.embedding_json, []),
    notes: run.notes,
    visionModel: run.vision_model,
    createdAt: run.created_at,
    images: (images.results ?? []).map((image) => ({
      ...image,
      previewUrl: `/api/images/${image.id}`,
      isSelected: Boolean(image.is_selected),
    })),
    features: (features.results ?? []).map((feature) => ({
      timeframe: feature.timeframe,
      featureKind: feature.feature_kind,
      feature: parseJsonField<Record<string, unknown>>(feature.feature_json, {}),
      createdAt: feature.created_at,
    })),
    outcome: outcome
      ? {
          ...outcome,
          action_fit: Boolean(outcome.action_fit),
        }
      : null,
  };
}

export async function saveOutcome(
  db: D1Database,
  analysisId: string,
  input: { actualDirection: DirectionLabel; actionFit: boolean; memo: string; horizonMinutes: number },
): Promise<void> {
  const exists = await db.prepare("SELECT id FROM analysis_runs WHERE id = ?").bind(analysisId).first();
  if (!exists) {
    throw new HttpError(404, "분석 기록을 찾지 못했습니다.");
  }

  await db
    .prepare(
      `INSERT INTO analysis_outcomes (
        id, analysis_id, short_term_hit, breakout_hit, close_up_hit, actual_direction,
        action_fit, horizon_minutes, memo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT(analysis_id) DO UPDATE SET
        short_term_hit = excluded.short_term_hit,
        breakout_hit = excluded.breakout_hit,
        close_up_hit = excluded.close_up_hit,
        actual_direction = excluded.actual_direction,
        action_fit = excluded.action_fit,
        horizon_minutes = excluded.horizon_minutes,
        memo = excluded.memo,
        updated_at = CURRENT_TIMESTAMP` ,
    )
    .bind(
      crypto.randomUUID(),
      analysisId,
      input.actualDirection === "상승 우세" ? 1 : 0,
      input.actionFit ? 1 : 0,
      input.actualDirection !== "하락 우세" ? 1 : 0,
      input.actualDirection,
      input.actionFit ? 1 : 0,
      input.horizonMinutes,
      input.memo,
    )
    .run();
}

export async function getImageRecord(db: D1Database, imageId: string): Promise<{ imageKey: string; contentType: string }> {
  const row = await db
    .prepare("SELECT image_key, content_type FROM analysis_images WHERE id = ?")
    .bind(imageId)
    .first<{ image_key: string; content_type: string }>();

  if (!row) {
    throw new HttpError(404, "이미지 기록을 찾지 못했습니다.");
  }

  return {
    imageKey: row.image_key,
    contentType: row.content_type,
  };
}

export async function persistReferenceCase(db: D1Database, referenceCase: PersistableReferenceCase): Promise<string> {
  const existing = await db
    .prepare("SELECT id FROM reference_cases WHERE sha256 = ?")
    .bind(referenceCase.sha256)
    .first<{ id: string }>();

  if (existing?.id) {
    return existing.id;
  }

  await db
    .prepare(
      `INSERT INTO reference_cases (
        id, symbol, timeframe, image_key, sha256, content_type, file_size, chart_source,
        quality_label, quality_score, classification_confidence, source_confidence,
        notes, tags_json, feature_snapshot_json, feature_vector_json, embedding_json,
        known_outcome_json, review_memo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)` ,
    )
    .bind(
      referenceCase.id,
      referenceCase.symbol,
      referenceCase.timeframe,
      referenceCase.imageKey,
      referenceCase.sha256,
      referenceCase.contentType,
      referenceCase.fileSize,
      referenceCase.chartSource,
      referenceCase.qualityLabel,
      referenceCase.qualityScore,
      referenceCase.classificationConfidence,
      referenceCase.sourceConfidence,
      referenceCase.notes,
      JSON.stringify(referenceCase.tags),
      JSON.stringify(referenceCase.featureSnapshot),
      JSON.stringify(referenceCase.featureVector),
      JSON.stringify(referenceCase.embedding),
      JSON.stringify(referenceCase.knownOutcome),
      referenceCase.knownOutcome.reviewMemo,
    )
    .run();

  return referenceCase.id;
}

export async function listReferenceCases(db: D1Database): Promise<unknown[]> {
  const result = await db
    .prepare(
      `SELECT id, symbol, timeframe, notes, tags_json, known_outcome_json, created_at
      FROM reference_cases
      ORDER BY created_at DESC
      LIMIT 40` ,
    )
    .all<Record<string, unknown>>();

  return (result.results ?? []).map((row) => ({
    id: row.id,
    symbol: row.symbol,
    timeframe: row.timeframe,
    notes: row.notes,
    tags: parseJsonField<string[]>(row.tags_json as string | null | undefined, []),
    knownOutcome: parseJsonField<KnownOutcome>(row.known_outcome_json as string | null | undefined, {
      direction: null,
      actionFit: null,
      reviewMemo: "",
    }),
    previewUrl: `/api/reference-cases/${row.id}/preview`,
    createdAt: row.created_at,
  }));
}

export async function saveReferenceCaseOutcome(
  db: D1Database,
  referenceCaseId: string,
  input: { actualDirection: DirectionLabel; actionFit: boolean; memo: string },
): Promise<void> {
  const exists = await db.prepare("SELECT id FROM reference_cases WHERE id = ?").bind(referenceCaseId).first();
  if (!exists) {
    throw new HttpError(404, "reference case를 찾지 못했습니다.");
  }

  const knownOutcome: KnownOutcome = {
    direction: input.actualDirection,
    actionFit: input.actionFit,
    reviewMemo: input.memo,
  };

  await db
    .prepare(
      `UPDATE reference_cases
      SET known_outcome_json = ?, review_memo = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?` ,
    )
    .bind(JSON.stringify(knownOutcome), input.memo, referenceCaseId)
    .run();
}

export async function getReferenceCaseImageRecord(
  db: D1Database,
  referenceCaseId: string,
): Promise<{ imageKey: string; contentType: string }> {
  const row = await db
    .prepare("SELECT image_key, content_type FROM reference_cases WHERE id = ?")
    .bind(referenceCaseId)
    .first<{ image_key: string; content_type: string }>();

  if (!row) {
    throw new HttpError(404, "reference case 이미지를 찾지 못했습니다.");
  }

  return {
    imageKey: row.image_key,
    contentType: row.content_type,
  };
}

export async function listSimilarityCandidates(db: D1Database): Promise<SimilarityCandidateRecord[]> {
  const referenceRows = await db
    .prepare(
      `SELECT
        id, symbol, timeframe, feature_snapshot_json, feature_vector_json, embedding_json, known_outcome_json
      FROM reference_cases
      ORDER BY updated_at DESC
      LIMIT 250` ,
    )
    .all<Record<string, string>>();

  const labeledAnalysisRows = await db
    .prepare(
      `SELECT
        runs.id,
        runs.symbol,
        runs.selected_images_json,
        runs.feature_snapshot_json,
        runs.feature_vector_json,
        runs.embedding_json,
        outcomes.actual_direction,
        outcomes.action_fit,
        outcomes.memo,
        outcomes.updated_at
      FROM analysis_runs AS runs
      INNER JOIN analysis_outcomes AS outcomes ON outcomes.analysis_id = runs.id
      ORDER BY outcomes.updated_at DESC
      LIMIT 250` ,
    )
    .all<Record<string, string | number>>();

  const referenceCandidates = (referenceRows.results ?? []).map((row) => ({
    referenceCaseId: row.id,
    sourceType: "reference-case" as const,
    symbol: row.symbol,
    timeframes: [row.timeframe as "1분봉" | "10분봉"],
    previewImage: `/api/reference-cases/${row.id}/preview`,
    knownOutcome: parseJsonField<KnownOutcome>(row.known_outcome_json, {
      direction: null,
      actionFit: null,
      reviewMemo: "",
    }),
    featureSnapshot: parseJsonField<FeatureSnapshot>(row.feature_snapshot_json, {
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
    }),
    featureVector: parseJsonField<number[]>(row.feature_vector_json, []),
    embedding: parseJsonField<number[]>(row.embedding_json, []),
  }));

  const labeledCandidates = (labeledAnalysisRows.results ?? []).map((row) => {
    const selectedImages = parseJsonField<Array<{ previewUrl?: string }>>(row.selected_images_json as string | null | undefined, []);
    return {
      referenceCaseId: row.id as string,
      sourceType: "labeled-analysis" as const,
      symbol: row.symbol as string,
      timeframes: parseJsonField<FeatureSnapshot>(row.feature_snapshot_json as string, {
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
      }).timeframes,
      previewImage: selectedImages[0]?.previewUrl ?? "",
      knownOutcome: {
        direction: (row.actual_direction as DirectionLabel | null | undefined) ?? null,
        actionFit: row.action_fit === null || row.action_fit === undefined ? null : Boolean(row.action_fit),
        reviewMemo: String(row.memo ?? ""),
        recordedAt: String(row.updated_at ?? ""),
      },
      featureSnapshot: parseJsonField<FeatureSnapshot>(row.feature_snapshot_json as string, {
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
      }),
      featureVector: parseJsonField<number[]>(row.feature_vector_json as string, []),
      embedding: parseJsonField<number[]>(row.embedding_json as string, []),
    };
  });

  return [...referenceCandidates, ...labeledCandidates].filter((candidate) => candidate.previewImage);
}
