-- FPL Tactician AI Database Schema
-- SQLite schema for Cloudflare D1

-- Store user's team snapshots by gameweek
CREATE TABLE IF NOT EXISTS team_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fpl_team_id INTEGER NOT NULL,
    gameweek INTEGER NOT NULL,
    team_value REAL NOT NULL,
    bank REAL NOT NULL,
    total_points INTEGER NOT NULL,
    gameweek_points INTEGER NOT NULL,
    overall_rank INTEGER,
    transfers_made INTEGER DEFAULT 0,
    hits_taken INTEGER DEFAULT 0,
    chips_used TEXT,
    squad_data TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(fpl_team_id, gameweek)
);

CREATE INDEX idx_team_history_team_gw ON team_history(fpl_team_id, gameweek DESC);

-- Track individual transfer decisions
CREATE TABLE IF NOT EXISTS transfer_decisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fpl_team_id INTEGER NOT NULL,
    gameweek INTEGER NOT NULL,
    player_out_id INTEGER NOT NULL,
    player_out_name TEXT NOT NULL,
    player_in_id INTEGER NOT NULL,
    player_in_name TEXT NOT NULL,
    transfer_cost INTEGER DEFAULT 0,
    reasoning TEXT,
    outcome_points INTEGER,
    was_successful BOOLEAN,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_transfers_team_gw ON transfer_decisions(fpl_team_id, gameweek DESC);
CREATE INDEX idx_transfers_outcome ON transfer_decisions(fpl_team_id, was_successful);

-- Store captain choices and outcomes
CREATE TABLE IF NOT EXISTS captain_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fpl_team_id INTEGER NOT NULL,
    gameweek INTEGER NOT NULL,
    captain_id INTEGER NOT NULL,
    captain_name TEXT NOT NULL,
    points_scored INTEGER,
    alternative_considered TEXT,
    reasoning TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(fpl_team_id, gameweek)
);

CREATE INDEX idx_captain_team_gw ON captain_history(fpl_team_id, gameweek DESC);

-- User strategy preferences and profile
CREATE TABLE IF NOT EXISTS user_preferences (
    fpl_team_id INTEGER PRIMARY KEY,
    risk_tolerance TEXT DEFAULT 'moderate',
    preferred_strategy TEXT,
    transfer_philosophy TEXT,
    chip_strategy TEXT,
    budget_approach TEXT,
    notes TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Conversation history for context
CREATE TABLE IF NOT EXISTS conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    fpl_team_id INTEGER,
    user_message TEXT NOT NULL,
    ai_response TEXT NOT NULL,
    context_data TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_conversations_session ON conversations(session_id, created_at DESC);
CREATE INDEX idx_conversations_team ON conversations(fpl_team_id, created_at DESC);

-- Track important decisions and outcomes
CREATE TABLE IF NOT EXISTS decision_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fpl_team_id INTEGER NOT NULL,
    gameweek INTEGER NOT NULL,
    decision_type TEXT NOT NULL,
    decision_data TEXT NOT NULL,
    ai_recommendation TEXT,
    user_choice TEXT,
    outcome_data TEXT,
    outcome_score INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_decisions_team_type ON decision_log(fpl_team_id, decision_type, gameweek DESC);
CREATE INDEX idx_decisions_outcome ON decision_log(fpl_team_id, outcome_score);

-- Cache for expensive calculations
CREATE TABLE IF NOT EXISTS calculation_cache (
    cache_key TEXT PRIMARY KEY,
    result_data TEXT NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_cache_expiry ON calculation_cache(expires_at);

-- Performance metrics for monitoring
CREATE TABLE IF NOT EXISTS performance_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    metric_type TEXT NOT NULL,
    metric_value REAL NOT NULL,
    metadata TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_metrics_type_time ON performance_metrics(metric_type, created_at DESC);
