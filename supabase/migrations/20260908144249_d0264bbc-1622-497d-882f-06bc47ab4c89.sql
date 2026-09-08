CREATE TABLE public.booking_charges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'extra',
  amount integer NOT NULL DEFAULT 0,
  description text NOT NULL DEFAULT '',
  created_by text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT ALL ON public.booking_charges TO service_role;

ALTER TABLE public.booking_charges ENABLE ROW LEVEL SECURITY;

CREATE INDEX booking_charges_booking_id_idx ON public.booking_charges(booking_id);

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS deposit_note text NOT NULL DEFAULT '';