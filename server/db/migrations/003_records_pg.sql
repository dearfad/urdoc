CREATE TABLE IF NOT EXISTS public.records (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  public boolean NOT NULL DEFAULT false,
  language text NOT NULL DEFAULT 'zh-CN'
);