CREATE TABLE IF NOT EXISTS public.keepalive (
  id smallint PRIMARY KEY DEFAULT 1,
  pinged_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.keepalive (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;