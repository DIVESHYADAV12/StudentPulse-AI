-- Version 001: PostgreSQL domain storage. Safe to run repeatedly.
CREATE SCHEMA IF NOT EXISTS studentpulse;
CREATE TABLE IF NOT EXISTS studentpulse.users (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object' AND data ? 'id' AND data->>'id' = id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS studentpulse.student_profiles (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object' AND data ? 'id' AND data->>'id' = id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS student_profiles_user_idx ON studentpulse.student_profiles ((data ->> 'user_id'));
CREATE TABLE IF NOT EXISTS studentpulse.skill_analyses (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object' AND data ? 'id' AND data->>'id' = id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS skill_analyses_user_idx ON studentpulse.skill_analyses ((data ->> 'user_id'));
CREATE TABLE IF NOT EXISTS studentpulse.mock_interviews (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object' AND data ? 'id' AND data->>'id' = id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mock_interviews_user_idx ON studentpulse.mock_interviews ((data ->> 'user_id'));
CREATE TABLE IF NOT EXISTS studentpulse.action_plans (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object' AND data ? 'id' AND data->>'id' = id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS action_plans_user_idx ON studentpulse.action_plans ((data ->> 'user_id'));
CREATE TABLE IF NOT EXISTS studentpulse.chat_sessions (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object' AND data ? 'id' AND data->>'id' = id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_sessions_user_idx ON studentpulse.chat_sessions ((data ->> 'user_id'));
CREATE TABLE IF NOT EXISTS studentpulse.quiz_sessions (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object' AND data ? 'id' AND data->>'id' = id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS quiz_sessions_user_idx ON studentpulse.quiz_sessions ((data ->> 'user_id'));
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON studentpulse.users ((lower(data ->> 'email')));
CREATE UNIQUE INDEX IF NOT EXISTS student_profiles_user_unique ON studentpulse.student_profiles ((data ->> 'user_id'));
CREATE UNIQUE INDEX IF NOT EXISTS action_plans_user_unique ON studentpulse.action_plans ((data ->> 'user_id'));
CREATE INDEX IF NOT EXISTS chat_conversation_idx ON studentpulse.chat_sessions ((data ->> 'user_id'), (data ->> 'conversation_id'), (data ->> 'timestamp'));
