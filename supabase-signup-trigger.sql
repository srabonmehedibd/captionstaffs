-- CAPTION LIFESTYLE: Signup trigger metadata mapping
-- Run only after reviewing your existing handle_new_user() function.
-- This preserves phone allowlist validation and creates every new profile inactive.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_phone text;
  v_full_name text;
  v_employee_id text;
  v_designation text;
BEGIN
  v_phone := regexp_replace(
    coalesce(new.phone, new.raw_user_meta_data ->> 'phone', ''),
    '[^0-9]', '', 'g'
  );

  IF length(v_phone) <> 11 THEN
    RAISE EXCEPTION 'A valid 11-digit staff phone number is required.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.staff_phone_allowlist a
    WHERE regexp_replace(coalesce(a.phone, ''), '[^0-9]', '', 'g') = v_phone
      AND a.is_enabled = true
  ) THEN
    RAISE EXCEPTION 'This phone number is not enabled for staff signup.';
  END IF;

  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  v_employee_id := nullif(trim(coalesce(new.raw_user_meta_data ->> 'employee_id', '')), '');
  v_designation := nullif(trim(coalesce(new.raw_user_meta_data ->> 'designation', '')), '');

  IF v_full_name IS NULL OR v_designation IS NULL THEN
    RAISE EXCEPTION 'Full name and designation are required.';
  END IF;

  INSERT INTO public.profiles (
    id, full_name, employee_id, designation, phone, role, is_active
  )
  VALUES (
    new.id, v_full_name, v_employee_id, v_designation,
    v_phone, 'staff', false
  );

  RETURN new;
END;
$$;

-- Do not alter or recreate the existing auth.users trigger unless it is missing.
-- Verify trigger attachment:
-- SELECT tgname FROM pg_trigger
-- WHERE tgrelid = 'auth.users'::regclass AND NOT tgisinternal;
