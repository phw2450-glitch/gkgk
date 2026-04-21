import type {
  FeatureSnapshot,
  ImageOverlayAnnotation,
  KnownOutcome,
  OverlayAnnotationItem,
  PatternRespectLabel,
  PhaseLabel,
  SequenceInsight,
  SessionBucket,
  SelectedImageSummary,
  SimilarCaseSummary,
  TimeframeObservation,
} from "./types";

export interface SimilarityCandidateRecord {
  referenceCaseId: string;
  sourceType: "reference-case" | "labeled-analysis";
  symbol: string;
  timeframes: Array<"1분봉" | "10분봉">;
  previewImage: string;
  knownOutcome: KnownOutcome;
  featureSnapshot: FeatureSnapshot;
  featureVector: number[];
  embedding: number[];
}

const CHART_BOUNDS = {
  x: 0.08,
  y: 0.14,
  width: 0.84,
  height: 0.68,
} as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function round(value: number): number {
  return Number(value.toFixed(4));
}

function normalizeCosine(score: number): number {
  return clamp((score + 1) / 2, 0, 1);
}

function cosineSimilarity(left: number[], right: number[]): number {
  if (!left.length || !right.length) {
    return 0;
  }

  const size = Math.min(left.length, right.length);
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  for (let index = 0; index < size; index += 1) {
    const l = left[index] ?? 0;
    const r = right[index] ?? 0;
    dot += l * r;
    leftNorm += l * l;
    rightNorm += r * r;
  }

  if (leftNorm === 0 || rightNorm === 0) {
    return 0;
  }

  return dot / (Math.sqrt(leftNorm) * Math.sqrt(rightNorm));
}

function trendValue(label: string): number {
  switch (label) {
    case "강한상승":
      return 1;
    case "상승":
      return 0.72;
    case "중립":
      return 0.46;
    default:
      return 0.18;
  }
}

function setupValue(label: string): number {
  switch (label) {
    case "눌림":
      return 0.78;
    case "돌파":
      return 0.88;
    case "상승 구간":
      return 0.62;
    case "지지 대기":
      return 0.55;
    case "과열":
      return 0.22;
    case "바닥형성":
      return 0.48;
    default:
      return 0.4;
  }
}

function volumeValue(label: string): number {
  switch (label) {
    case "강함":
      return 0.85;
    case "보통":
      return 0.58;
    case "약함":
      return 0.28;
    default:
      return 0.44;
  }
}

function directionValue(label: string): number {
  switch (label) {
    case "상승 우세":
      return 0.86;
    case "중립":
      return 0.52;
    default:
      return 0.18;
  }
}

function actionValue(label: string): number {
  switch (label) {
    case "지금 진입":
      return 0.94;
    case "눌림 대기":
      return 0.7;
    case "상승 구간":
      return 0.58;
    case "지지 대기":
      return 0.46;
    default:
      return 0.2;
  }
}

function sessionValue(label: SessionBucket): number {
  switch (label) {
    case "프리마켓 초반":
      return 0.18;
    case "프리마켓 중반":
      return 0.34;
    case "정규장 초반":
      return 0.58;
    case "정규장 중반":
      return 0.72;
    case "정규장 후반":
      return 0.84;
    case "애프터마켓":
      return 0.94;
    default:
      return 0.5;
  }
}

function phaseValue(label: PhaseLabel): number {
  switch (label) {
    case "급등 시작":
      return 0.86;
    case "상승 확장":
      return 0.76;
    case "횡보":
      return 0.46;
    case "눌림":
      return 0.66;
    case "재돌파 시도":
      return 0.7;
    case "실패/이탈":
      return 0.18;
    case "바닥형성":
      return 0.38;
    default:
      return 0.5;
  }
}

function dominantValue<T extends string>(values: T[], fallback: T): T {
  if (!values.length) {
    return fallback;
  }

  const counts = new Map<T, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return [...counts.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] ?? fallback;
}

function parseRange(value: string): [number, number] | null {
  const matches = value.match(/[\d,.]+/g);
  if (!matches || matches.length < 2) {
    return null;
  }

  const start = Number(matches[0].replaceAll(",", ""));
  const end = Number(matches[1].replaceAll(",", ""));
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return null;
  }

  return start <= end ? [start, end] : [end, start];
}

function parseFirstPrice(value: string): number | null {
  const match = value.match(/[\d,.]+/);
  if (!match) {
    return null;
  }
  const parsed = Number(match[0].replaceAll(",", ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function priceToY(price: number, priceMin: number, priceMax: number): number {
  if (priceMax <= priceMin) {
    return round(CHART_BOUNDS.y + CHART_BOUNDS.height / 2);
  }

  const ratio = clamp((priceMax - price) / (priceMax - priceMin), 0, 1);
  return round(CHART_BOUNDS.y + ratio * CHART_BOUNDS.height);
}

function buildLine(label: string, color: string, price: number, priceMin: number, priceMax: number): OverlayAnnotationItem {
  const y = priceToY(price, priceMin, priceMax);
  return {
    type: "line",
    color,
    label,
    x1: CHART_BOUNDS.x,
    y1: y,
    x2: CHART_BOUNDS.x + CHART_BOUNDS.width,
    y2: y,
  };
}

function buildZone(label: string, color: string, fromPrice: number, toPrice: number, priceMin: number, priceMax: number): OverlayAnnotationItem {
  const top = priceToY(Math.max(fromPrice, toPrice), priceMin, priceMax);
  const bottom = priceToY(Math.min(fromPrice, toPrice), priceMin, priceMax);
  return {
    type: "zone",
    color,
    label,
    x: CHART_BOUNDS.x,
    y: round(Math.min(top, bottom)),
    width: CHART_BOUNDS.width,
    height: round(Math.abs(bottom - top)),
  };
}

export function buildFeatureSnapshot(input: {
  chartSource: FeatureSnapshot["chartSource"];
  direction: FeatureSnapshot["direction"];
  actionLabel: FeatureSnapshot["actionLabel"];
  alignment: number;
  todayTurnoverPct: number;
  recent5dTurnoverPct: number;
  shortTermScore: number;
  breakoutRetestScore: number;
  closeUpScore: number;
  supportLevels: number[];
  resistanceLevels: number[];
  observations: TimeframeObservation[];
}): FeatureSnapshot {
  return {
    chartSource: input.chartSource,
    timeframes: input.observations.map((item) => item.timeframe),
    timeRangeLabels: input.observations.map((item) => item.visibleTimeRange),
    sessionBuckets: input.observations.map((item) => item.sessionBucket),
    phaseLabels: input.observations.map((item) => item.phaseLabel),
    trendDirections: input.observations.map((item) => item.trendDirection),
    setupTypes: input.observations.map((item) => item.setupType),
    volumeLabels: input.observations.map((item) => item.volumeExpansion),
    actionLabel: input.actionLabel,
    direction: input.direction,
    alignment: input.alignment,
    todayTurnoverPct: Number(input.todayTurnoverPct.toFixed(2)),
    recent5dTurnoverPct: Number(input.recent5dTurnoverPct.toFixed(2)),
    shortTermScore: input.shortTermScore,
    breakoutRetestScore: input.breakoutRetestScore,
    closeUpScore: input.closeUpScore,
    supportLevels: [...input.supportLevels],
    resistanceLevels: [...input.resistanceLevels],
  };
}

export function buildFeatureVector(snapshot: FeatureSnapshot): number[] {
  const oneMinuteTrend = trendValue(snapshot.trendDirections[0] ?? "중립");
  const tenMinuteTrend = trendValue(snapshot.trendDirections[1] ?? snapshot.trendDirections[0] ?? "중립");
  const oneMinuteSetup = setupValue(snapshot.setupTypes[0] ?? "혼합");
  const tenMinuteSetup = setupValue(snapshot.setupTypes[1] ?? snapshot.setupTypes[0] ?? "혼합");
  const oneMinuteVolume = volumeValue(snapshot.volumeLabels[0] ?? "불명");
  const tenMinuteVolume = volumeValue(snapshot.volumeLabels[1] ?? snapshot.volumeLabels[0] ?? "불명");
  const sessionBuckets = snapshot.sessionBuckets ?? [];
  const phaseLabels = snapshot.phaseLabels ?? [];
  const primarySession = sessionValue(sessionBuckets[0] ?? "불명");
  const secondarySession = sessionValue(sessionBuckets[1] ?? sessionBuckets[0] ?? "불명");
  const primaryPhase = phaseValue(phaseLabels[0] ?? "불명");
  const secondaryPhase = phaseValue(phaseLabels[1] ?? phaseLabels[0] ?? "불명");

  return [
    snapshot.chartSource === "toss" ? 1 : 0,
    snapshot.timeframes.includes("1분봉") ? 1 : 0,
    snapshot.timeframes.includes("10분봉") ? 1 : 0,
    oneMinuteTrend,
    tenMinuteTrend,
    oneMinuteSetup,
    tenMinuteSetup,
    oneMinuteVolume,
    tenMinuteVolume,
    directionValue(snapshot.direction),
    actionValue(snapshot.actionLabel),
    snapshot.alignment / 100,
    snapshot.todayTurnoverPct / 100,
    snapshot.recent5dTurnoverPct / 100,
    snapshot.shortTermScore / 100,
    snapshot.breakoutRetestScore / 100,
    snapshot.closeUpScore / 100,
    primarySession,
    secondarySession,
    primaryPhase,
    secondaryPhase,
  ].map((item) => Number(item.toFixed(6)));
}

export function buildFeatureSummary(snapshot: FeatureSnapshot): string {
  return [
    `chart_source=${snapshot.chartSource}`,
    `timeframes=${snapshot.timeframes.join("+") || "none"}`,
    `time_ranges=${snapshot.timeRangeLabels?.join("/") || "none"}`,
    `sessions=${snapshot.sessionBuckets?.join("/") || "none"}`,
    `phases=${snapshot.phaseLabels?.join("/") || "none"}`,
    `trend=${snapshot.trendDirections.join("/") || "none"}`,
    `setup=${snapshot.setupTypes.join("/") || "none"}`,
    `volume=${snapshot.volumeLabels.join("/") || "none"}`,
    `direction=${snapshot.direction}`,
    `action=${snapshot.actionLabel}`,
    `alignment=${snapshot.alignment}`,
    `turnover=${snapshot.todayTurnoverPct}/${snapshot.recent5dTurnoverPct}`,
    `scores=${snapshot.shortTermScore}/${snapshot.breakoutRetestScore}/${snapshot.closeUpScore}`,
  ].join(" | ");
}

export function buildOverlayAnnotations(input: {
  currentPrice: number;
  predictionHorizon: string;
  direction: FeatureSnapshot["direction"];
  actionLabel: FeatureSnapshot["actionLabel"];
  buyZonePrimary: string;
  buyZoneSecondary: string;
  invalidation: string;
  supportLevels: number[];
  resistanceLevels: number[];
  selectedImages: Array<SelectedImageSummary & { timeframe: "1분봉" | "10분봉" }>;
  observations: TimeframeObservation[];
}): ImageOverlayAnnotation[] {
  const primaryRange = parseRange(input.buyZonePrimary);
  const secondaryRange = parseRange(input.buyZoneSecondary);
  const invalidationPrice = parseFirstPrice(input.invalidation);

  const candidateLevels = [
    input.currentPrice,
    ...(primaryRange ?? []),
    ...(secondaryRange ?? []),
    ...input.supportLevels,
    ...input.resistanceLevels,
  ].filter((value) => Number.isFinite(value) && value > 0);

  const priceMin = Math.min(...candidateLevels) * 0.985;
  const priceMax = Math.max(...candidateLevels) * 1.015;

  return input.selectedImages.map((image) => {
    const observation = input.observations.find((item) => item.timeframe === image.timeframe);
    const supportLevels = observation?.supportCandidates?.length ? observation.supportCandidates : input.supportLevels;
    const resistanceLevels = observation?.resistanceCandidates?.length ? observation.resistanceCandidates : input.resistanceLevels;
    const items: OverlayAnnotationItem[] = [
      {
        type: "label",
        color: "#8b3110",
        x: round(CHART_BOUNDS.x + 0.018),
        y: round(CHART_BOUNDS.y + 0.03),
        text: `${input.direction} · ${input.actionLabel} · ${input.predictionHorizon}`,
      },
      {
        type: "marker",
        color: "#2563eb",
        label: "현재가",
        x: round(CHART_BOUNDS.x + CHART_BOUNDS.width * 0.88),
        y: priceToY(input.currentPrice, priceMin, priceMax),
      },
    ];

    if (primaryRange) {
      items.push(buildZone("대표 매수존", "rgba(14,128,93,0.18)", primaryRange[0], primaryRange[1], priceMin, priceMax));
    }

    if (secondaryRange) {
      items.push(buildZone("보수적 매수존", "rgba(180,77,31,0.14)", secondaryRange[0], secondaryRange[1], priceMin, priceMax));
    }

    if (invalidationPrice) {
      items.push(buildLine("무효화", "#a6352b", invalidationPrice, priceMin, priceMax));
    }

    for (const level of supportLevels.slice(0, 2)) {
      items.push(buildLine("지지", "#0e805d", level, priceMin, priceMax));
    }

    for (const level of resistanceLevels.slice(0, 2)) {
      items.push(buildLine("저항", "#af6c10", level, priceMin, priceMax));
    }

    return {
      imageId: image.imageId,
      imageKey: image.imageKey,
      timeframe: image.timeframe,
      chartSource: image.chartSource,
      chartBounds: { ...CHART_BOUNDS },
      items,
    };
  });
}

function buildReasonSummary(current: FeatureSnapshot, candidate: FeatureSnapshot): string {
  const reasons: string[] = [];
  const currentSessions = current.sessionBuckets ?? [];
  const candidateSessions = candidate.sessionBuckets ?? [];
  const currentPhases = current.phaseLabels ?? [];
  const candidatePhases = candidate.phaseLabels ?? [];

  const timeframeOverlap = current.timeframes.filter((item) => candidate.timeframes.includes(item));
  if (timeframeOverlap.length) {
    reasons.push(`${timeframeOverlap.join("+")} 구조`);
  }

  const sharedSetup = current.setupTypes.filter((item) => candidate.setupTypes.includes(item));
  if (sharedSetup.length) {
    reasons.push(`${sharedSetup[0]} 패턴`);
  }

  const sharedSession = currentSessions.filter((item) => candidateSessions.includes(item) && item !== "불명");
  if (sharedSession.length) {
    reasons.push(`${sharedSession[0]} 시간대`);
  }

  const sharedPhase = currentPhases.filter((item) => candidatePhases.includes(item) && item !== "불명");
  if (sharedPhase.length) {
    reasons.push(`${sharedPhase[0]} 단계`);
  }

  const sharedTrend = current.trendDirections.filter((item) => candidate.trendDirections.includes(item));
  if (sharedTrend.length) {
    reasons.push(`${sharedTrend[0]} 흐름`);
  }

  const sharedVolume = current.volumeLabels.filter((item) => candidate.volumeLabels.includes(item));
  if (sharedVolume.length) {
    reasons.push(`거래량 ${sharedVolume[0]}`);
  }

  if (current.direction === candidate.direction) {
    reasons.push(`${candidate.direction} 방향 일치`);
  }

  return reasons.length ? `${reasons.slice(0, 3).join(" · ")} 유사` : "가격 구조와 점수 조합이 유사";
}

function candidatePrimarySession(snapshot: FeatureSnapshot): SessionBucket {
  return snapshot.sessionBuckets?.[0] ?? "불명";
}

function candidatePrimaryPhase(snapshot: FeatureSnapshot): PhaseLabel {
  return snapshot.phaseLabels?.[0] ?? "불명";
}

function candidatePrimaryTimeRange(snapshot: FeatureSnapshot): string {
  return snapshot.timeRangeLabels?.[0] ?? "시간 미상";
}

export function rankSimilarCases(input: {
  currentSnapshot: FeatureSnapshot;
  currentFeatureVector: number[];
  currentEmbedding: number[];
  candidates: SimilarityCandidateRecord[];
  limit?: number;
}): SimilarCaseSummary[] {
  const currentTimeframes = input.currentSnapshot.timeframes;
  const primaryTimeframe = currentTimeframes[0];
  const primarySession = input.currentSnapshot.sessionBuckets?.[0] ?? "불명";
  const primaryPhase = input.currentSnapshot.phaseLabels?.[0] ?? "불명";
  const scored = input.candidates
    .filter((candidate) => {
      if (!currentTimeframes.length) {
        return true;
      }

      return currentTimeframes.some((timeframe) => candidate.timeframes.includes(timeframe));
    })
    .map((candidate) => {
      const featureScore = normalizeCosine(cosineSimilarity(input.currentFeatureVector, candidate.featureVector));
      const embeddingScore =
        input.currentEmbedding.length && candidate.embedding.length
          ? normalizeCosine(cosineSimilarity(input.currentEmbedding, candidate.embedding))
          : featureScore;

      const timeframeOverlap =
        input.currentSnapshot.timeframes.filter((item) => candidate.timeframes.includes(item)).length /
        Math.max(input.currentSnapshot.timeframes.length, 1);
      const exactTimeframeBonus = primaryTimeframe && candidate.timeframes.includes(primaryTimeframe) ? 0.16 : 0;
      const sessionBonus =
        primarySession !== "불명" && candidatePrimarySession(candidate.featureSnapshot) === primarySession ? 0.08 : 0;
      const phaseBonus = primaryPhase !== "불명" && candidatePrimaryPhase(candidate.featureSnapshot) === primaryPhase ? 0.06 : 0;
      const directionBonus = input.currentSnapshot.direction === candidate.featureSnapshot.direction ? 0.08 : 0;
      const actionBonus = input.currentSnapshot.actionLabel === candidate.featureSnapshot.actionLabel ? 0.05 : 0;

      const similarityScore = clamp(
        (featureScore * 0.44 +
          embeddingScore * 0.22 +
          timeframeOverlap * 0.12 +
          exactTimeframeBonus +
          sessionBonus +
          phaseBonus +
          directionBonus +
          actionBonus) *
          100,
        0,
        100,
      );

      return {
        referenceCaseId: candidate.referenceCaseId,
        sourceType: candidate.sourceType,
        symbol: candidate.symbol,
        similarityScore: Number(similarityScore.toFixed(1)),
        timeframes: candidate.timeframes,
        previewImage: candidate.previewImage,
        knownOutcome: candidate.knownOutcome,
        visibleTimeRange: candidatePrimaryTimeRange(candidate.featureSnapshot),
        sessionBucket: candidatePrimarySession(candidate.featureSnapshot),
        phaseLabel: candidatePrimaryPhase(candidate.featureSnapshot),
        reasonSummary: buildReasonSummary(input.currentSnapshot, candidate.featureSnapshot),
      } satisfies SimilarCaseSummary;
    })
    .sort((left, right) => right.similarityScore - left.similarityScore);

  return scored.slice(0, input.limit ?? 8);
}

export function buildSequenceInsight(input: {
  currentSnapshot: FeatureSnapshot;
  similarCases: SimilarCaseSummary[];
}): SequenceInsight {
  const focusTimeframes = input.currentSnapshot.timeframes;
  const primaryTimeframe = focusTimeframes[0];
  const primaryTimeRange = input.currentSnapshot.timeRangeLabels?.[0] ?? "시간 미상";
  const primarySessionBucket = input.currentSnapshot.sessionBuckets?.[0] ?? "불명";
  const primaryPhaseLabel = input.currentSnapshot.phaseLabels?.[0] ?? "불명";
  const timeframeMatches = primaryTimeframe
    ? input.similarCases.filter((item) => item.timeframes.includes(primaryTimeframe))
    : input.similarCases;
  const timeWindowMatches =
    primarySessionBucket === "불명"
      ? []
      : timeframeMatches.filter((item) => item.sessionBucket === primarySessionBucket);
  const phaseMatches =
    primaryPhaseLabel === "불명" ? [] : timeframeMatches.filter((item) => item.phaseLabel === primaryPhaseLabel);
  const topMatches = timeframeMatches.slice(0, 6);

  let supportive = 0;
  let opposing = 0;
  for (const item of topMatches) {
    if (item.knownOutcome.direction) {
      if (item.knownOutcome.direction === input.currentSnapshot.direction) {
        supportive += 1;
      } else {
        opposing += 1;
      }
    }

    if (item.knownOutcome.actionFit === true) {
      supportive += 0.5;
    } else if (item.knownOutcome.actionFit === false) {
      opposing += 0.5;
    }
  }

  const averageSimilarity =
    topMatches.reduce((sum, item) => sum + item.similarityScore, 0) / Math.max(topMatches.length, 1);
  const patternRespectScore = clamp(
    Math.round(averageSimilarity * 0.72 + timeWindowMatches.length * 4 + phaseMatches.length * 3 + supportive * 5 - opposing * 7),
    0,
    100,
  );
  const patternRespectLabel: PatternRespectLabel =
    patternRespectScore >= 72 ? "유지 중" : patternRespectScore >= 48 ? "경계" : "이탈 가능성";
  const dominantSessionBucket = dominantValue(
    timeframeMatches
      .map((item) => item.sessionBucket)
      .filter((item): item is SessionBucket => Boolean(item) && item !== "불명"),
    "불명" as SessionBucket,
  );
  const dominantPhaseLabel = dominantValue(
    timeframeMatches
      .map((item) => item.phaseLabel)
      .filter((item): item is PhaseLabel => Boolean(item) && item !== "불명"),
    "불명" as PhaseLabel,
  );

  const notes = [
    primaryTimeframe ? `${primaryTimeframe} 유사 사례 ${timeframeMatches.length}건을 우선 비교했습니다.` : "업로드된 차트 시간대를 기준으로 유사 사례를 비교했습니다.",
    primarySessionBucket !== "불명"
      ? `${primarySessionBucket}와 같은 시간 구간 사례 ${timeWindowMatches.length}건이 함께 묶였습니다.`
      : "이미지에서 정확한 시간 구간이 뚜렷하지 않아 봉 구조 위주로 비교했습니다.",
    dominantPhaseLabel !== "불명"
      ? `유사 사례 다수는 ${dominantPhaseLabel} 단계에 모였습니다.`
      : "유사 사례의 패턴 단계는 아직 한 방향으로 모이지 않았습니다.",
  ];

  return {
    focusTimeframes,
    primaryTimeRange,
    primarySessionBucket,
    primaryPhaseLabel,
    timeframeMatchCount: timeframeMatches.length,
    timeWindowMatchCount: timeWindowMatches.length,
    dominantSessionBucket,
    dominantPhaseLabel,
    patternRespectScore,
    patternRespectLabel,
    notes,
  };
}

export function filterTrainableCases<T extends { knownOutcome: KnownOutcome }>(cases: T[]): T[] {
  return cases.filter((caseItem) => caseItem.knownOutcome.direction !== null && caseItem.knownOutcome.actionFit !== null);
}
