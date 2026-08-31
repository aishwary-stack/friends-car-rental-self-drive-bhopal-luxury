CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  name text NOT NULL DEFAULT '',
  vehicle_id text NOT NULL DEFAULT '',
  car_label text NOT NULL DEFAULT '',
  plan text NOT NULL DEFAULT 'day',
  pickup timestamptz,
  ret timestamptz,
  hours integer NOT NULL DEFAULT 0,
  kms integer NOT NULL DEFAULT 0,
  days integer NOT NULL DEFAULT 0,
  base integer NOT NULL DEFAULT 0,
  gst integer NOT NULL DEFAULT 0,
  deposit integer NOT NULL DEFAULT 0,
  total integer NOT NULL DEFAULT 0,
  payment_status text NOT NULL DEFAULT 'unpaid',
  created_by_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.bookings TO service_role;

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

CREATE INDEX bookings_phone_idx ON public.bookings (phone);

CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();