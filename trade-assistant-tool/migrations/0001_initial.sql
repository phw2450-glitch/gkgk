CREATE TABLE IF NOT EXISTS analysis_runs (
  id TEXT PRIMARY KEY,
  symbol TEXT NOT NULL,
  current_price REAL NOT NULL,
  float_shares REAL NOT NULL,
  today_volume REAL NOT NULL,
  recent_5d_volume REAL NOT NULL,
  today_turnover_pct REAL NOT NULL,
  recent_5d_turnover_pct REAL NOT NULL,
  analysis_status TEXT NOT NULL,
  timeframe_summary TEXT NOT NULL,
  overall_action TEXT NOT NULL,
  short_term_grade TEXT NOT NULL,
  short_term_score INTEGER NOT NULL,
  breakout_retest_grade TEXT NOT NULL,
  breakout_retest_score INTEGER NOT NULL,
  close_up_grade TEXT NOT NULL,
  close_up_score INTEGER NOT NULL,
  buy_zone_primary TEXT NOT NULL,
  buy_zone_secondary TEXT NOT NULL,
  invalidation TEXT NOT NULL,
  evidence_json TEXT NOT NULL,
  warnings_json TEXT NOT NULL,
  selected_images_json TEXT NOT NULL,
  notes TEXT NOT NULL,
  vision_model TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS analysis_images (
  id TEXT PRIMARY KEY,
  analysis_id TEXT NOT NULL,
  image_key TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  content_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  timeframe TEXT NOT NULL,
  quality_label TEXT NOT NULL,
  quality_score INTEGER NOT NULL,
  classification_confidence INTEGER NOT NULL,
  duplicate_of_key TEXT,
  is_selected INTEGER NOT NULL DEFAULT 0,
  classification_notes TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (analysis_id) REFERENCES analysis_runs(id)
);

CREATE TABLE IF NOT EXISTS analysis_features (
  id TEXT PRIMARY KEY,
  analysis_id TEXT NOT NULL,
  timeframe TEXT NOT NULL,
  feature_kind TEXT NOT NULL,
  feature_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (analysis_id) REFERENCES analysis_runs(id)
);

CREATE TABLE IF NOT EXISTS analysis_outcomes (
  id TEXT PRIMARY KEY,
  analysis_id TEXT NOT NULL UNIQUE,
  short_term_hit INTEGER NOT NULL,
  breakout_hit INTEGER NOT NULL,
  close_up_hit INTEGER NOT NULL,
  memo TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (analysis_id) REFERENCES analysis_runs(id)
);

CREATE INDEX IF NOT EXISTS idx_analysis_runs_created_at ON analysis_runs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analysis_images_analysis_id ON analysis_images(analysis_id);
CREATE INDEX IF NOT EXISTS idx_analysis_images_image_key ON analysis_images(image_key);
CREATE INDEX IF NOT EXISTS idx_analysis_features_analysis_id ON analysis_features(analysis_id);
