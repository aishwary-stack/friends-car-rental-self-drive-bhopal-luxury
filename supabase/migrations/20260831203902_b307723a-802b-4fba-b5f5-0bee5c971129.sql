ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS start_video text,
  ADD COLUMN IF NOT EXISTS start_odo_photo text,
  ADD COLUMN IF NOT EXISTS start_odo integer,
  ADD COLUMN IF NOT EXISTS started_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS end_video text,
  ADD COLUMN IF NOT EXISTS end_odo_photo text,
  ADD COLUMN IF NOT EXISTS end_odo integer,
  ADD COLUMN IF NOT EXISTS ended_at timestamp with time zone;