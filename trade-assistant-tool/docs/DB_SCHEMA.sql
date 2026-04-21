CREATE TABLE chart_uploads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  symbol TEXT NOT NULL,
  timeframe TEXT NOT NULL,
  image_name TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE analysis_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  symbol TEXT NOT NULL,
  timeframe TEXT NOT NULL,
  current_price REAL NOT NULL,
  float_shares INTEGER NOT NULL,
  today_volume INTEGER NOT NULL,
  recent_5d_volume INTEGER NOT NULL,
  today_turnover_pct REAL NOT NULL,
  recent_5d_turnover_pct REAL NOT NULL,
  structure TEXT,
  support_1 REAL,
  support_2 REAL,
  resistance_1 REAL,
  resistance_2 REAL,
  target_1 REAL,
  target_2 REAL,
  risk_level TEXT,
  confidence_score INTEGER,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
