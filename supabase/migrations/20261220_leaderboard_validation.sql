BEGIN;

-- Historical scores do not have a recorded miss count.
ALTER TABLE public.leaderboard
  ADD COLUMN IF NOT EXISTS missed integer
  CHECK (missed BETWEEN 0 AND 40);

-- Existing rows remain unchanged; new anonymous submissions must satisfy game bounds.
ALTER POLICY "Anyone can submit leaderboard score"
  ON public.leaderboard
  TO anon
  WITH CHECK (
    name = btrim(name)
    AND char_length(name) BETWEEN 1 AND 20
    AND gender IN ('BOY', 'GIRL')
    AND total_time > 0 AND total_time < 'Infinity'::numeric
    AND accuracy BETWEEN 0 AND 0.05
    AND missed IS NOT NULL AND missed BETWEEN 0 AND 40
  );

COMMIT;
