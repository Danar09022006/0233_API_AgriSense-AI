-- AgriSense AI PostgreSQL 15+ Schema
-- All Primary Keys use native UUID (gen_random_uuid())

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  refresh_token TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plant_name VARCHAR(100) NOT NULL,
  species VARCHAR(100) NOT NULL,
  location VARCHAR(100) NOT NULL,
  local_image_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_diagnoses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id UUID NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  disease_name VARCHAR(150) NOT NULL,
  confidence_score DOUBLE PRECISION NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 100),
  symptoms TEXT NOT NULL,
  treatment_recommendation TEXT NOT NULL,
  is_verified_by_expert BOOLEAN NOT NULL DEFAULT FALSE,
  expert_notes TEXT,
  scan_date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS care_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id UUID NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  action_type VARCHAR(50) NOT NULL,
  schedule_date DATE NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS disease_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  disease_name VARCHAR(150) NOT NULL,
  host_plant VARCHAR(150) NOT NULL,
  symptoms TEXT NOT NULL,
  treatment_guide TEXT NOT NULL,
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL
);

-- Indexes for common query & search paths
CREATE INDEX IF NOT EXISTS idx_plants_user_id ON plants(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_diagnoses_plant_id ON ai_diagnoses(plant_id);
CREATE INDEX IF NOT EXISTS idx_care_schedules_plant_id ON care_schedules(plant_id);
CREATE INDEX IF NOT EXISTS idx_care_schedules_date ON care_schedules(schedule_date);
CREATE INDEX IF NOT EXISTS idx_disease_catalog_name ON disease_catalog(disease_name);
