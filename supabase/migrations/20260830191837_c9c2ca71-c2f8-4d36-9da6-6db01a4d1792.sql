ALTER TABLE public.car_prices
  ADD COLUMN IF NOT EXISTS per_hour numeric,
  ADD COLUMN IF NOT EXISTS per_km numeric;