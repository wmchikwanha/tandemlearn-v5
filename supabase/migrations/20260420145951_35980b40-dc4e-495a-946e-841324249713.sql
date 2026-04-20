ALTER TABLE public.guardian_access_codes
ADD COLUMN preferred_language text NOT NULL DEFAULT 'en';