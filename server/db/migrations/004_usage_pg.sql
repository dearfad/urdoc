CREATE TABLE IF NOT EXISTS public.usage (
  day date NOT NULL,
  key text NOT NULL,
  count bigint NOT NULL DEFAULT 0 CHECK (count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, key)
);