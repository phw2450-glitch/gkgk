import { describe, expect, it } from "vitest";

import {
  buildSequenceInsight,
  buildFeatureSnapshot,
  buildFeatureVector,
  buildOverlayAnnotations,
  filterTrainableCases,
  rankSimilarCases,
} from "../src/lib/analysis/patterns";

describe("pattern helpers", () => {
  it("builds overlay annotations for selected images", () => {
    const annotations = buildOverlayAnnotations({
      currentPrice: 100,
      predictionHorizon: "향후 10~30분",
      direction: "상승 우세",
      actionLabel: "지금 진입",
      buyZonePrimary: "98 ~ 100",
      buyZoneSecondary: "95 ~ 98",
      invalidation: "95 하회 시 구조 약화로 판단",
      supportLevels: [98, 95],
      resistanceLevels: [103, 106],
      selectedImages: [
        {
          imageId: "img-1",
          imageKey: "case/1.png",
          timeframe: "1분봉",
          chartSource: "toss",
          qualityLabel: "good",
          qualityScore: 90,
          classificationConfidence: 92,
          previewUrl: "/api/images/img-1",
        },
      ],
      observations: [
        {
          index: 0,
          timeframe: "1분봉",
          visibleSymbol: "TSLA",
          visiblePrice: 100,
          visibleTimeRange: "05:30~06:10",
          sessionBucket: "프리마켓 초반",
          phaseLabel: "상승 확장",
          trendDirection: "상승",
          setupType: "돌파",
          volumeExpansion: "강함",
          fastMaPosition: "상단",
          midMaPosition: "상단",
          fastMaSlope: "상승",
          midMaSlope: "상승",
          pullbackQuality: 72,
          breakoutReadiness: 84,
          closeStrength: 80,
          patternHoldScore: 82,
          supportCandidates: [98, 95],
          resistanceCandidates: [103, 106],
          riskFlags: [],
          evidence: [],
        },
      ],
    });

    expect(annotations).toHaveLength(1);
    expect(annotations[0].items.some((item) => item.type === "zone")).toBe(true);
    expect(annotations[0].items.some((item) => item.type === "line")).toBe(true);
    expect(annotations[0].items.some((item) => item.type === "label")).toBe(true);
  });

  it("ranks the most similar case first and filters trainable cases", () => {
    const currentSnapshot = buildFeatureSnapshot({
      chartSource: "toss",
      direction: "상승 우세",
      actionLabel: "지금 진입",
      alignment: 82,
      todayTurnoverPct: 14,
      recent5dTurnoverPct: 31,
      shortTermScore: 79,
      breakoutRetestScore: 75,
      closeUpScore: 68,
      supportLevels: [98, 95],
      resistanceLevels: [103, 106],
      observations: [
        {
          index: 0,
          timeframe: "1분봉",
          visibleSymbol: "TSLA",
          visiblePrice: 100,
          visibleTimeRange: "05:30~06:10",
          sessionBucket: "프리마켓 초반",
          phaseLabel: "상승 확장",
          trendDirection: "상승",
          setupType: "돌파",
          volumeExpansion: "강함",
          fastMaPosition: "상단",
          midMaPosition: "상단",
          fastMaSlope: "상승",
          midMaSlope: "상승",
          pullbackQuality: 72,
          breakoutReadiness: 84,
          closeStrength: 80,
          patternHoldScore: 82,
          supportCandidates: [98, 95],
          resistanceCandidates: [103, 106],
          riskFlags: [],
          evidence: [],
        },
      ],
    });
    const currentVector = buildFeatureVector(currentSnapshot);
    const weakSnapshot = buildFeatureSnapshot({
      chartSource: "toss",
      direction: "하락 우세",
      actionLabel: "비추천",
      alignment: 22,
      todayTurnoverPct: 5,
      recent5dTurnoverPct: 10,
      shortTermScore: 28,
      breakoutRetestScore: 26,
      closeUpScore: 24,
      supportLevels: [50],
      resistanceLevels: [55],
      observations: [
        {
          index: 0,
          timeframe: "10분봉",
          visibleSymbol: "AMD",
          visiblePrice: 52,
          visibleTimeRange: "08:00~09:20",
          sessionBucket: "정규장 중반",
          phaseLabel: "실패/이탈",
          trendDirection: "하락",
          setupType: "과열",
          volumeExpansion: "약함",
          fastMaPosition: "하단",
          midMaPosition: "하단",
          fastMaSlope: "하락",
          midMaSlope: "하락",
          pullbackQuality: 22,
          breakoutReadiness: 18,
          closeStrength: 24,
          patternHoldScore: 20,
          supportCandidates: [50],
          resistanceCandidates: [55],
          riskFlags: [],
          evidence: [],
        },
      ],
    });

    const ranked = rankSimilarCases({
      currentSnapshot,
      currentFeatureVector: currentVector,
      currentEmbedding: currentVector,
      candidates: [
        {
          referenceCaseId: "ref-1",
          sourceType: "reference-case",
          symbol: "TSLA",
          timeframes: ["1분봉"],
          previewImage: "/api/reference-cases/ref-1/preview",
          knownOutcome: {
            direction: "상승 우세",
            actionFit: true,
            reviewMemo: "정확히 일치",
          },
          featureSnapshot: currentSnapshot,
          featureVector: currentVector,
          embedding: currentVector,
        },
        {
          referenceCaseId: "ref-2",
          sourceType: "reference-case",
          symbol: "AMD",
          timeframes: ["10분봉"],
          previewImage: "/api/reference-cases/ref-2/preview",
          knownOutcome: {
            direction: null,
            actionFit: null,
            reviewMemo: "",
          },
          featureSnapshot: weakSnapshot,
          featureVector: buildFeatureVector(weakSnapshot),
          embedding: buildFeatureVector(weakSnapshot),
        },
      ],
      limit: 5,
    });

    expect(ranked[0].referenceCaseId).toBe("ref-1");
    expect(ranked.every((item) => item.timeframes.includes("1분봉"))).toBe(true);
    expect(ranked[0].sessionBucket).toBe("프리마켓 초반");
    expect(filterTrainableCases(ranked)).toHaveLength(1);
    expect(filterTrainableCases(ranked)[0].referenceCaseId).toBe("ref-1");
  });

  it("builds a sequence insight from timeframe and time-window matches", () => {
    const snapshot = buildFeatureSnapshot({
      chartSource: "toss",
      direction: "상승 우세",
      actionLabel: "눌림 대기",
      alignment: 77,
      todayTurnoverPct: 0,
      recent5dTurnoverPct: 0,
      shortTermScore: 74,
      breakoutRetestScore: 70,
      closeUpScore: 68,
      supportLevels: [98],
      resistanceLevels: [103],
      observations: [
        {
          index: 0,
          timeframe: "1분봉",
          visibleSymbol: "",
          visiblePrice: 100,
          visibleTimeRange: "05:20~06:00",
          sessionBucket: "프리마켓 초반",
          phaseLabel: "눌림",
          trendDirection: "상승",
          setupType: "눌림",
          volumeExpansion: "강함",
          fastMaPosition: "상단",
          midMaPosition: "상단",
          fastMaSlope: "상승",
          midMaSlope: "상승",
          pullbackQuality: 72,
          breakoutReadiness: 68,
          closeStrength: 73,
          patternHoldScore: 75,
          supportCandidates: [98],
          resistanceCandidates: [103],
          riskFlags: [],
          evidence: [],
        },
      ],
    });

    const insight = buildSequenceInsight({
      currentSnapshot: snapshot,
      similarCases: [
        {
          referenceCaseId: "ref-1",
          sourceType: "reference-case",
          symbol: "패턴 사례",
          similarityScore: 88,
          timeframes: ["1분봉"],
          previewImage: "/a",
          knownOutcome: { direction: "상승 우세", actionFit: true, reviewMemo: "" },
          visibleTimeRange: "05:10~05:55",
          sessionBucket: "프리마켓 초반",
          phaseLabel: "눌림",
          reasonSummary: "유사",
        },
        {
          referenceCaseId: "ref-2",
          sourceType: "reference-case",
          symbol: "패턴 사례",
          similarityScore: 76,
          timeframes: ["1분봉"],
          previewImage: "/b",
          knownOutcome: { direction: "상승 우세", actionFit: true, reviewMemo: "" },
          visibleTimeRange: "05:40~06:15",
          sessionBucket: "프리마켓 초반",
          phaseLabel: "상승 확장",
          reasonSummary: "유사",
        },
      ],
    });

    expect(insight.primarySessionBucket).toBe("프리마켓 초반");
    expect(insight.timeframeMatchCount).toBe(2);
    expect(insight.timeWindowMatchCount).toBe(2);
    expect(insight.patternRespectLabel).toBe("유지 중");
  });
});
