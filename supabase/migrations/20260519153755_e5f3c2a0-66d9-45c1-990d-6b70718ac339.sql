-- Booking status enum
CREATE TYPE public.booking_status AS ENUM ('pending', 'confirmed', 'cancelled');

-- Bookings table
CREATE TABLE public.bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL,
  guest_id UUID NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  guests INTEGER NOT NULL DEFAULT 1,
  status public.booking_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_bookings_property ON public.bookings(property_id);
CREATE INDEX idx_bookings_dates ON public.bookings(property_id, check_in, check_out) WHERE status <> 'cancelled';

-- Validation trigger: check_out > check_in, no overlaps for active bookings
CREATE OR REPLACE FUNCTION public.validate_booking()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.check_out <= NEW.check_in THEN
    RAISE EXCEPTION 'La fecha de salida debe ser posterior a la fecha de entrada';
  END IF;

  IF NEW.status <> 'cancelled' AND EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.property_id = NEW.property_id
      AND b.id <> NEW.id
      AND b.status <> 'cancelled'
      AND b.check_in < NEW.check_out
      AND b.check_out > NEW.check_in
  ) THEN
    RAISE EXCEPTION 'Estas fechas ya están reservadas para esta propiedad';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_booking_trigger
BEFORE INSERT OR UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.validate_booking();

CREATE TRIGGER update_bookings_updated_at
BEFORE UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- Anyone can see active bookings (needed to display blocked dates publicly)
CREATE POLICY "Anyone can view active bookings"
ON public.bookings FOR SELECT
USING (status <> 'cancelled');

-- Guests can see their own bookings (any status)
CREATE POLICY "Guests can view their own bookings"
ON public.bookings FOR SELECT
USING (auth.uid() = guest_id);

-- Owners can see bookings on their properties
CREATE POLICY "Owners can view bookings on their properties"
ON public.bookings FOR SELECT
USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = auth.uid()));

-- Authenticated users can create bookings as themselves
CREATE POLICY "Authenticated users can create bookings"
ON public.bookings FOR INSERT
WITH CHECK (auth.uid() = guest_id);

-- Guest can update (cancel) own booking
CREATE POLICY "Guests can update their own bookings"
ON public.bookings FOR UPDATE
USING (auth.uid() = guest_id);

-- Owner can update bookings on their property
CREATE POLICY "Owners can update bookings on their properties"
ON public.bookings FOR UPDATE
USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = auth.uid()));

-- Guest can delete own booking
CREATE POLICY "Guests can delete their own bookings"
ON public.bookings FOR DELETE
USING (auth.uid() = guest_id);