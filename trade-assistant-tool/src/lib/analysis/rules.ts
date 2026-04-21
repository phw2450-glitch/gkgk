import { buildFeatureSnapshot, buildFeatureVector } from "./patterns";

import type { ClassifiedImage, DetailedVisionAnalysis, EvaluatedAnalysis, Grade, ManualAnalysisInput } from "./types";

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function formatPrice(value: number): string {
  if (value >= 1000) {
    return Math.round(value).toLocaleString("ko-KR");
  }
  if (value >= 100) {
    return value.toFixed(2);
  }
  return value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
}

function turnover(volume: number, floatShares: number): number {
  if (floatShares <= 0) {
    return 0;
  }
  return Number(((volume / floatShares) * 100).toFixed(2));
}

function trendScore(direction: string): number {
  switch (direction) {
    case "강한상승":
      return 92;
    case "상승":
      return 74;
    case "중립":
      return 52;
    default:
      return 28;
  }
}

function volumeScore(label: string): number {
  switch (label) {
    case "강함":
      return 82;
    case "보통":
      return 61;
    case "약함":
      return 39;
    default:
      return 48;
  }
}

function maBias(position: string, slope: string): number {
  let score = 45;
  if (position === "상단") score += 18;
  if (position === "근접") score += 8;
  if (position === "하단") score -= 12;
  if (slope === "상승") score += 14;
  if (slope === "평탄") score += 4;
  if (slope === "하락") score -= 14;
  return clamp(score, 15, 95);
}

function gradeFromScore(score: number): Grade {
  if (score >= 72) return "높음";
  if (score >= 50) return "보통";
  return "낮음";
}

function normalizeComparable(value: string): string {
  return value.trim().replace(/\s+/g, "").toUpperCase();
}

function roundLevel(value: number): number {
  return Number(value.toFixed(value < 100 ? 3 : value < 1000 ? 2 : 0));
}

function resolveReferencePrice(manualInput: ManualAnalysisInput, detailedAnalysis: DetailedVisionAnalysis): number {
  if (manualInput.currentPrice > 0) {
    return manualInput.currentPrice;
  }

  const visiblePrice = detailedAnalysis.observations.find((item) => item.visiblePrice > 0)?.visiblePrice;
  if (visiblePrice && Number.isFinite(visiblePrice)) {
    return visiblePrice;
  }

  const candidateLevels = detailedAnalysis.observations
    .flatMap((item) => [...item.supportCandidates, ...item.resistanceCandidates])
    .filter((value) => value > 0);

  if (candidateLevels.length) {
    return candidateLevels.sort((left, right) => left - right)[Math.floor(candidateLevels.length / 2)] ?? 1;
  }

  return 1;
}

export function evaluateAnalysis(input: {
  manualInput: ManualAnalysisInput;
  classifiedImages: ClassifiedImage[];
  detailedAnalysis: DetailedVisionAnalysis;
}): EvaluatedAnalysis {
  const { manualInput, classifiedImages, detailedAnalysis } = input;
  const referencePrice = resolveReferencePrice(manualInput, detailedAnalysis);
  const todayTurnoverPct = turnover(manualInput.todayVolume, manualInput.floatShares);
  const recent5dTurnoverPct = turnover(manualInput.recent5dVolume, manualInput.floatShares);

  const obs1m = detailedAnalysis.observations.find((item) => item.timeframe === "1분봉");
  const obs10m = detailedAnalysis.observations.find((item) => item.timeframe === "10분봉");
  const hasFullSet = Boolean(obs1m && obs10m);
  const chartSource = classifiedImages.every((item) => item.chartSource === "toss") ? "toss" : "unsupported";
  const warnings = new Set<string>();
  const evidence: string[] = [];

  const duplicateCount = classifiedImages.filter((item) => item.duplicateOfKey).length;
  if (duplicateCount > 0) {
    warnings.add(`중복 이미지 ${duplicateCount}장은 보조 증거로만 처리했습니다.`);
  }

  if (!hasFullSet) {
    warnings.add("1분봉과 10분봉 대표 이미지가 모두 확보되지 않아 부분 분석으로 반환합니다.");
  }

  const noteText = manualInput.notes.toLowerCase();
  const alignment = detailedAnalysis.crossTimeframeAlignment || (hasFullSet ? 55 : 40);
  const turnoverComposite = clamp(todayTurnoverPct * 2.4 + recent5dTurnoverPct * 0.45, 18, 95);

  const oneMinuteTrend = obs1m ? trendScore(obs1m.trendDirection) : 45;
  const tenMinuteTrend = obs10m ? trendScore(obs10m.trendDirection) : 48;
  const oneMinuteVolume = obs1m ? volumeScore(obs1m.volumeExpansion) : 48;
  const tenMinuteVolume = obs10m ? volumeScore(obs10m.volumeExpansion) : 48;
  const oneMinuteMa = obs1m ? maBias(obs1m.fastMaPosition, obs1m.fastMaSlope) : 48;
  const tenMinuteMa = obs10m ? maBias(obs10m.midMaPosition, obs10m.midMaSlope) : 50;

  let shortTermScore = Math.round(
    oneMinuteTrend * 0.22 +
      (obs1m?.breakoutReadiness ?? 45) * 0.22 +
      (obs1m?.closeStrength ?? 45) * 0.16 +
      oneMinuteVolume * 0.12 +
      oneMinuteMa * 0.14 +
      alignment * 0.14,
  );

  let breakoutRetestScore = Math.round(
    (obs1m?.breakoutReadiness ?? 45) * 0.23 +
      (obs10m?.breakoutReadiness ?? 50) * 0.22 +
      (obs1m?.pullbackQuality ?? 44) * 0.12 +
      tenMinuteVolume * 0.13 +
      turnoverComposite * 0.12 +
      alignment * 0.18,
  );

  let closeUpScore = Math.round(
    tenMinuteTrend * 0.24 +
      (obs10m?.closeStrength ?? 50) * 0.22 +
      (obs1m?.closeStrength ?? 45) * 0.10 +
      tenMinuteMa * 0.10 +
      recent5dTurnoverPct * 0.22 +
      alignment * 0.12,
  );

  if (noteText.includes("눌림")) {
    shortTermScore += 3;
    breakoutRetestScore += 4;
    evidence.push("메모에서 눌림 시나리오가 명시되어 눌림 재진입 가중치를 반영했습니다.");
  }

  if (noteText.includes("돌파")) {
    shortTermScore += 5;
    breakoutRetestScore += 6;
    evidence.push("메모에서 돌파 시나리오가 명시되어 돌파 유지 가중치를 반영했습니다.");
  }

  if (todayTurnoverPct >= 25) {
    shortTermScore -= 6;
    breakoutRetestScore -= 8;
    closeUpScore -= 6;
    warnings.add("당일 회전율이 매우 높아 단기 과열 구간일 수 있습니다.");
  }

  for (const observation of detailedAnalysis.observations) {
    for (const flag of observation.riskFlags) {
      warnings.add(flag);
      if (/(과열|장대음봉|매도압력|이격|약화)/.test(flag)) {
        shortTermScore -= 5;
        breakoutRetestScore -= 6;
        closeUpScore -= 4;
      }
    }

    evidence.push(...observation.evidence.slice(0, 2));

    const visibleSymbol = normalizeComparable(observation.visibleSymbol);
    const manualSymbol = normalizeComparable(manualInput.symbol);
    if (
      visibleSymbol &&
      manualSymbol &&
      /^[A-Z0-9.-]+$/.test(visibleSymbol) &&
      /^[A-Z0-9.-]+$/.test(manualSymbol) &&
      visibleSymbol !== manualSymbol
    ) {
      warnings.add(`이미지 종목 표시(${observation.visibleSymbol})와 수동 입력(${manualInput.symbol})이 다릅니다.`);
    }

    if (observation.visiblePrice > 0 && manualInput.currentPrice > 0) {
      const gapPct = Math.abs(observation.visiblePrice - manualInput.currentPrice) / manualInput.currentPrice;
      if (gapPct >= 0.12) {
        warnings.add(`이미지 가격(${formatPrice(observation.visiblePrice)})와 수동 입력 현재가가 12% 이상 차이납니다.`);
      }
    }
  }

  shortTermScore = clamp(shortTermScore, 18, 95);
  breakoutRetestScore = clamp(breakoutRetestScore, 16, 95);
  closeUpScore = clamp(closeUpScore, 18, 95);

  const supportCandidates = detailedAnalysis.observations
    .flatMap((item) => item.supportCandidates)
    .filter((value) => value > 0 && value < referencePrice)
    .map(roundLevel);
  const resistanceCandidates = detailedAnalysis.observations
    .flatMap((item) => item.resistanceCandidates)
    .filter((value) => value > referencePrice)
    .map(roundLevel);

  const defaultSupport1 = roundLevel(referencePrice * (1 - Math.max(0.012, todayTurnoverPct / 1000 || 0.012)));
  const defaultSupport2 = roundLevel(referencePrice * (1 - Math.max(0.028, todayTurnoverPct / 350 || 0.028)));
  const defaultResistance1 = roundLevel(referencePrice * (1 + Math.max(0.018, todayTurnoverPct / 900 || 0.018)));
  const defaultResistance2 = roundLevel(referencePrice * (1 + Math.max(0.04, todayTurnoverPct / 280 || 0.04)));

  const uniqueSupports = [...new Set([...supportCandidates, defaultSupport1, defaultSupport2])].sort((left, right) => right - left);
  const uniqueResistances = [...new Set([...resistanceCandidates, defaultResistance1, defaultResistance2])].sort((left, right) => left - right);

  const primarySupport = uniqueSupports[0] ?? defaultSupport1;
  const secondarySupport = uniqueSupports.find((value) => value < primarySupport) ?? defaultSupport2;

  const analysisStatus = hasFullSet ? "완전 분석" : "부분 분석";
  const analysisCompleteness = analysisStatus;
  const timeframeSummary = hasFullSet
    ? "1분봉과 10분봉 대표 이미지가 모두 확보되어 교차 분석을 완료했습니다."
    : `대표 이미지 구성: ${obs1m ? "1분봉 확보" : "1분봉 없음"}, ${obs10m ? "10분봉 확보" : "10분봉 없음"}.`;

  if (manualInput.floatShares > 0 && (manualInput.todayVolume > 0 || manualInput.recent5dVolume > 0)) {
    evidence.push(`당일 회전율 ${todayTurnoverPct}% / 최근 5일 회전율 ${recent5dTurnoverPct}%를 수동 입력 기준으로 반영했습니다.`);
  } else {
    evidence.push("거래량/티커 입력 없이 차트 구조와 시간 흐름 중심으로 분석했습니다.");
  }
  evidence.push(...detailedAnalysis.overallNotes);

  const directionalScore = Math.round(
    oneMinuteTrend * 0.3 +
      tenMinuteTrend * 0.26 +
      (obs1m?.breakoutReadiness ?? 45) * 0.14 +
      (obs10m?.closeStrength ?? 48) * 0.14 +
      alignment * 0.08 +
      turnoverComposite * 0.08,
  );

  let direction: EvaluatedAnalysis["direction"] = "중립";
  if (directionalScore >= 63) {
    direction = "상승 우세";
  } else if (directionalScore <= 43) {
    direction = "하락 우세";
  }

  const supportGapPct = Math.abs(referencePrice - primarySupport) / Math.max(referencePrice, 1);
  let actionLabel: EvaluatedAnalysis["actionLabel"] = "비추천";
  if (chartSource === "toss" && direction === "상승 우세") {
    if (hasFullSet && shortTermScore >= 72 && breakoutRetestScore >= 70 && warnings.size < 3) {
      actionLabel = obs1m?.setupType === "돌파" || (obs1m?.breakoutReadiness ?? 0) >= 80 ? "지금 진입" : "눌림 대기";
    } else if (supportGapPct <= 0.012 && breakoutRetestScore >= 58) {
      actionLabel = "지지 대기";
    } else if (shortTermScore >= 58) {
      actionLabel = hasFullSet ? "눌림 대기" : "상승 구간";
    } else {
      actionLabel = "상승 구간";
    }
  } else if (chartSource === "toss" && direction === "중립" && supportGapPct <= 0.012) {
    actionLabel = "지지 대기";
  }

  let overallAction: EvaluatedAnalysis["overallAction"] = "대기";
  if (actionLabel === "지금 진입" || actionLabel === "눌림 대기") {
    overallAction = "매수 후보";
  } else if (actionLabel === "비추천" || direction === "하락 우세") {
    overallAction = "비추천";
  }

  const featureSnapshot = buildFeatureSnapshot({
    chartSource,
    direction,
    actionLabel,
    alignment,
    todayTurnoverPct,
    recent5dTurnoverPct,
    shortTermScore,
    breakoutRetestScore,
    closeUpScore,
    supportLevels: uniqueSupports.slice(0, 3),
    resistanceLevels: uniqueResistances.slice(0, 3),
    observations: detailedAnalysis.observations,
  });

  return {
    analysisStatus,
    analysisCompleteness,
    timeframeSummary,
    overallAction,
    direction,
    predictionHorizon: "향후 10~30분",
    actionLabel,
    chartSource,
    shortTermGrade: gradeFromScore(shortTermScore),
    shortTermScore,
    breakoutRetestGrade: gradeFromScore(breakoutRetestScore),
    breakoutRetestScore,
    closeUpGrade: gradeFromScore(closeUpScore),
    closeUpScore,
    buyZonePrimary: `${formatPrice(primarySupport)} ~ ${formatPrice(referencePrice)}`,
    buyZoneSecondary: `${formatPrice(secondarySupport)} ~ ${formatPrice(primarySupport)}`,
    invalidation: `${formatPrice(secondarySupport)} 하회 시 구조 약화로 판단`,
    evidence: [...new Set(evidence)].slice(0, 8),
    warnings: [...warnings],
    todayTurnoverPct,
    recent5dTurnoverPct,
    supportLevels: uniqueSupports.slice(0, 3),
    resistanceLevels: uniqueResistances.slice(0, 3),
    overlayAnnotations: [],
    similarCases: [],
    referencePrice,
    featureSnapshot,
    featureVector: buildFeatureVector(featureSnapshot),
    embedding: [],
  };
}
