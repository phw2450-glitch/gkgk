export type Timeframe = "1분봉" | "10분봉" | "unknown";
export type QualityLabel = "good" | "fair" | "poor";
export type Grade = "높음" | "보통" | "낮음";
export type OverallAction = "매수 후보" | "대기" | "비추천";
export type AnalysisStatus = "완전 분석" | "부분 분석";
export type AnalysisCompleteness = AnalysisStatus;
export type ChartSource = "toss" | "unsupported";
export type DirectionLabel = "상승 우세" | "하락 우세" | "중립";
export type ActionLabel = "지금 진입" | "눌림 대기" | "상승 구간" | "지지 대기" | "비추천";
export type OverlayItemType = "box" | "line" | "zone" | "marker" | "label";
export type SessionBucket =
  | "프리마켓 초반"
  | "프리마켓 중반"
  | "정규장 초반"
  | "정규장 중반"
  | "정규장 후반"
  | "애프터마켓"
  | "불명";
export type PhaseLabel =
  | "급등 시작"
  | "상승 확장"
  | "횡보"
  | "눌림"
  | "재돌파 시도"
  | "실패/이탈"
  | "바닥형성"
  | "불명";
export type PatternRespectLabel = "유지 중" | "경계" | "이탈 가능성";

export interface ManualAnalysisInput {
  symbol: string;
  currentPrice: number;
  floatShares: number;
  todayVolume: number;
  recent5dVolume: number;
  notes: string;
}

export interface UploadedImageAsset {
  imageKey: string;
  contentType: string;
  fileSize: number;
  sha256: string;
  base64Data: string;
}

export interface ClassifiedImage extends UploadedImageAsset {
  timeframe: Timeframe;
  chartSource: ChartSource;
  sourceConfidence: number;
  classificationConfidence: number;
  qualityLabel: QualityLabel;
  qualityScore: number;
  classificationNotes: string;
  visibleSymbol: string;
  visiblePrice: number;
  duplicateOfKey?: string;
}

export interface SelectedImageSummary {
  imageId: string;
  imageKey: string;
  timeframe: Timeframe;
  chartSource: ChartSource;
  qualityLabel: QualityLabel;
  qualityScore: number;
  classificationConfidence: number;
  previewUrl: string;
}

export interface OverlayBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OverlayAnnotationItem {
  type: OverlayItemType;
  color: string;
  label?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  text?: string;
}

export interface ImageOverlayAnnotation {
  imageId: string;
  imageKey: string;
  timeframe: "1분봉" | "10분봉";
  chartSource: ChartSource;
  chartBounds: OverlayBounds;
  items: OverlayAnnotationItem[];
}

export interface KnownOutcome {
  direction: DirectionLabel | null;
  actionFit: boolean | null;
  reviewMemo: string;
  recordedAt?: string;
}

export interface SimilarCaseSummary {
  referenceCaseId: string;
  sourceType: "reference-case" | "labeled-analysis";
  symbol: string;
  similarityScore: number;
  timeframes: Array<"1분봉" | "10분봉">;
  previewImage: string;
  knownOutcome: KnownOutcome;
  visibleTimeRange: string;
  sessionBucket: SessionBucket;
  phaseLabel: PhaseLabel;
  reasonSummary: string;
}

export interface FeatureSnapshot {
  chartSource: ChartSource;
  timeframes: Array<"1분봉" | "10분봉">;
  timeRangeLabels: string[];
  sessionBuckets: SessionBucket[];
  phaseLabels: PhaseLabel[];
  trendDirections: string[];
  setupTypes: string[];
  volumeLabels: string[];
  actionLabel: ActionLabel;
  direction: DirectionLabel;
  alignment: number;
  todayTurnoverPct: number;
  recent5dTurnoverPct: number;
  shortTermScore: number;
  breakoutRetestScore: number;
  closeUpScore: number;
  supportLevels: number[];
  resistanceLevels: number[];
}

export interface TimeframeObservation {
  index: number;
  timeframe: "1분봉" | "10분봉";
  visibleSymbol: string;
  visiblePrice: number;
  visibleTimeRange: string;
  sessionBucket: SessionBucket;
  phaseLabel: PhaseLabel;
  trendDirection: "강한상승" | "상승" | "중립" | "하락";
  setupType: "눌림" | "돌파" | "과열" | "바닥형성" | "혼합";
  volumeExpansion: "강함" | "보통" | "약함" | "불명";
  fastMaPosition: "상단" | "하단" | "근접" | "불명";
  midMaPosition: "상단" | "하단" | "근접" | "불명";
  fastMaSlope: "상승" | "평탄" | "하락" | "불명";
  midMaSlope: "상승" | "평탄" | "하락" | "불명";
  pullbackQuality: number;
  breakoutReadiness: number;
  closeStrength: number;
  patternHoldScore: number;
  supportCandidates: number[];
  resistanceCandidates: number[];
  riskFlags: string[];
  evidence: string[];
}

export interface SequenceInsight {
  focusTimeframes: Array<"1분봉" | "10분봉">;
  primaryTimeRange: string;
  primarySessionBucket: SessionBucket;
  primaryPhaseLabel: PhaseLabel;
  timeframeMatchCount: number;
  timeWindowMatchCount: number;
  dominantSessionBucket: SessionBucket;
  dominantPhaseLabel: PhaseLabel;
  patternRespectScore: number;
  patternRespectLabel: PatternRespectLabel;
  notes: string[];
}

export interface DetailedVisionAnalysis {
  observations: TimeframeObservation[];
  crossTimeframeAlignment: number;
  overallNotes: string[];
}

export interface EvaluatedAnalysis {
  analysisStatus: AnalysisStatus;
  analysisCompleteness: AnalysisCompleteness;
  timeframeSummary: string;
  overallAction: OverallAction;
  direction: DirectionLabel;
  predictionHorizon: string;
  actionLabel: ActionLabel;
  chartSource: ChartSource;
  shortTermGrade: Grade;
  shortTermScore: number;
  breakoutRetestGrade: Grade;
  breakoutRetestScore: number;
  closeUpGrade: Grade;
  closeUpScore: number;
  buyZonePrimary: string;
  buyZoneSecondary: string;
  invalidation: string;
  evidence: string[];
  warnings: string[];
  todayTurnoverPct: number;
  recent5dTurnoverPct: number;
  supportLevels: number[];
  resistanceLevels: number[];
  overlayAnnotations: ImageOverlayAnnotation[];
  similarCases: SimilarCaseSummary[];
  referencePrice: number;
  featureSnapshot: FeatureSnapshot;
  featureVector: number[];
  embedding: number[];
}

export interface PersistableImageRow {
  id: string;
  analysisId: string;
  imageKey: string;
  sha256: string;
  contentType: string;
  fileSize: number;
  timeframe: Timeframe;
  chartSource: ChartSource;
  sourceConfidence: number;
  qualityLabel: QualityLabel;
  qualityScore: number;
  classificationConfidence: number;
  duplicateOfKey?: string;
  isSelected: boolean;
  classificationNotes: string;
}

export interface PersistableFeatureRow {
  id: string;
  analysisId: string;
  timeframe: string;
  featureKind: string;
  featureJson: string;
}

export interface PersistableAnalysis {
  analysisId: string;
  manualInput: ManualAnalysisInput;
  evaluated: EvaluatedAnalysis;
  selectedImages: SelectedImageSummary[];
  imageRows: PersistableImageRow[];
  featureRows: PersistableFeatureRow[];
  visionModel: string;
}

export interface ReferenceCaseInput {
  symbol: string;
  timeframe: "1분봉" | "10분봉";
  imageKey: string;
  notes: string;
  tags: string[];
}

export interface PersistableReferenceCase {
  id: string;
  symbol: string;
  timeframe: "1분봉" | "10분봉";
  imageKey: string;
  sha256: string;
  contentType: string;
  fileSize: number;
  chartSource: ChartSource;
  qualityLabel: QualityLabel;
  qualityScore: number;
  classificationConfidence: number;
  sourceConfidence: number;
  notes: string;
  tags: string[];
  featureSnapshot: FeatureSnapshot;
  featureVector: number[];
  embedding: number[];
  knownOutcome: KnownOutcome;
  previewUrl: string;
  parseStatus: string;
}
