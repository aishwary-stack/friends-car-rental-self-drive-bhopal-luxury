CREATE TABLE public.car_prices (
  vehicle_id text PRIMARY KEY,
  price integer NOT NULL CHECK (price >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.car_prices TO anon;
GRANT SELECT ON public.car_prices TO authenticated;
GRANT ALL ON public.car_prices TO service_role;

ALTER TABLE public.car_prices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Car prices are publicly readable"
ON public.car_prices FOR SELECT
USING (true);

CREATE TRIGGER update_car_prices_updated_at
BEFORE UPDATE ON public.car_prices
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();