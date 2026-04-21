ALTER TABLE analysis_runs ADD COLUMN analysis_completeness TEXT NOT NULL DEFAULT '부분 분석';
ALTER TABLE analysis_runs ADD COLUMN direction TEXT NOT NULL DEFAULT '중립';
ALTER TABLE analysis_runs ADD COLUMN prediction_horizon TEXT NOT NULL DEFAULT '향후 10~30분';
ALTER TABLE analysis_runs ADD COLUMN action_label TEXT NOT NULL DEFAULT '비추천';
ALTER TABLE analysis_runs ADD COLUMN chart_source TEXT NOT NULL DEFAULT 'toss';
ALTER TABLE analysis_runs ADD COLUMN overlay_annotations_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE analysis_runs ADD COLUMN similar_cases_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE analysis_runs ADD COLUMN feature_snapshot_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE analysis_runs ADD COLUMN feature_vector_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE analysis_runs ADD COLUMN embedding_json TEXT NOT NULL DEFAULT '[]';

ALTER TABLE analysis_images ADD COLUMN chart_source TEXT NOT NULL DEFAULT 'toss';
ALTER TABLE analysis_images ADD COLUMN source_confidence INTEGER NOT NULL DEFAULT 0;

ALTER TABLE analysis_outcomes ADD COLUMN actual_direction TEXT NOT NULL DEFAULT '중립';
ALTER TABLE analysis_outcomes ADD COLUMN action_fit INTEGER NOT NULL DEFAULT 0;
ALTER TABLE analysis_outcomes ADD COLUMN horizon_minutes INTEGER NOT NULL DEFAULT 30;

CREATE TABLE IF NOT EXISTS reference_cases (
  id TEXT PRIMARY KEY,
  symbol TEXT NOT NULL,
  timeframe TEXT NOT NULL,
  image_key TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  content_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  chart_source TEXT NOT NULL,
  quality_label TEXT NOT NULL,
  quality_score INTEGER NOT NULL,
  classification_confidence INTEGER NOT NULL,
  source_confidence INTEGER NOT NULL,
  notes TEXT NOT NULL,
  tags_json TEXT NOT NULL,
  feature_snapshot_json TEXT NOT NULL,
  feature_vector_json TEXT NOT NULL,
  embedding_json TEXT NOT NULL,
  known_outcome_json TEXT NOT NULL,
  review_memo TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analysis_runs_direction ON analysis_runs(direction, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reference_cases_created_at ON reference_cases(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reference_cases_symbol_timeframe ON reference_cases(symbol, timeframe);
