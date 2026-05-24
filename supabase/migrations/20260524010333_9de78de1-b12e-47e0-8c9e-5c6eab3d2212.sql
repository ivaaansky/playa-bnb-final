-- Add arrendatario detail fields to landlord_applications
ALTER TABLE public.landlord_applications
  ADD COLUMN IF NOT EXISTS cedula text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS address text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS birth_date date;

-- Update approval trigger to copy data into profile when application is approved
CREATE OR REPLACE FUNCTION public.handle_application_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'approved' AND OLD.status <> 'approved' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.user_id, 'arrendatario')
    ON CONFLICT DO NOTHING;

    UPDATE public.profiles
    SET
      full_name = COALESCE(NULLIF(NEW.full_name, ''), full_name),
      phone_whatsapp = COALESCE(NULLIF(NEW.phone, ''), phone_whatsapp),
      cedula = COALESCE(NULLIF(NEW.cedula, ''), cedula),
      address = COALESCE(NULLIF(NEW.address, ''), address),
      city = COALESCE(NULLIF(NEW.city, ''), city),
      birth_date = COALESCE(NEW.birth_date, birth_date)
    WHERE user_id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$function$;

-- Make sure the trigger exists (was missing)
DROP TRIGGER IF EXISTS on_application_approval ON public.landlord_applications;
CREATE TRIGGER on_application_approval
AFTER UPDATE ON public.landlord_applications
FOR EACH ROW
EXECUTE FUNCTION public.handle_application_approval();