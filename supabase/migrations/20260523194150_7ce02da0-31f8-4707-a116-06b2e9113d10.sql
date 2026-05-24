DELETE FROM public.properties WHERE id IN (
  SELECT id FROM (
    SELECT id, row_number() OVER (PARTITION BY beach_zone ORDER BY created_at ASC) AS rn
    FROM public.properties
  ) t WHERE rn > 5
);