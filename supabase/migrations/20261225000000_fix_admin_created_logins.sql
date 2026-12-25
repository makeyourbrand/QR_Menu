-- Fix: owner accounts created (or edited) from the admin panel could not sign in.
--
-- Cause: admin_create_user inserted straight into auth.users and left Supabase's
-- token columns (confirmation_token, recovery_token, email_change, …) as NULL.
-- Supabase Auth cannot read NULL there, so every password sign-in for those
-- accounts failed with "Database error querying schema". Emails were also stored
-- exactly as typed, but Supabase looks them up in lower case.
--
-- This script:
--   1. repairs every existing account (fills the empty token columns, lower-cases emails),
--   2. recreates admin_create_user and admin_update_user so new accounts work.
-- Safe to run more than once.

-- 1. Helper: put '' in any token column that is NULL (only for columns this Supabase version has).
CREATE OR REPLACE FUNCTION public.auth_fill_empty_tokens(target_user_id UUID DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  col TEXT;
BEGIN
  FOREACH col IN ARRAY ARRAY[
    'confirmation_token', 'recovery_token', 'email_change_token_new',
    'email_change_token_current', 'email_change', 'phone_change',
    'phone_change_token', 'reauthentication_token'
  ] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'auth' AND table_name = 'users' AND column_name = col
    ) THEN
      IF target_user_id IS NULL THEN
        EXECUTE format('UPDATE auth.users SET %I = '''' WHERE %I IS NULL', col, col);
      ELSE
        EXECUTE format('UPDATE auth.users SET %I = '''' WHERE %I IS NULL AND id = $1', col, col) USING target_user_id;
      END IF;
    END IF;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.auth_fill_empty_tokens(UUID) FROM PUBLIC, anon, authenticated;

-- 2. Repair the accounts that already exist.
SELECT public.auth_fill_empty_tokens(NULL);

UPDATE auth.users u
SET email = lower(trim(u.email)), updated_at = NOW()
WHERE u.email IS NOT NULL
  AND u.email <> lower(trim(u.email))
  AND NOT EXISTS (
    SELECT 1 FROM auth.users o WHERE o.id <> u.id AND o.email = lower(trim(u.email))
  );

UPDATE auth.identities i
SET identity_data = i.identity_data || jsonb_build_object('email', lower(trim(i.identity_data->>'email'))),
    updated_at = NOW()
WHERE i.provider = 'email'
  AND i.identity_data ? 'email'
  AND i.identity_data->>'email' <> lower(trim(i.identity_data->>'email'));

-- 3. Create owner accounts the way Supabase expects.
CREATE OR REPLACE FUNCTION public.admin_create_user(new_email TEXT, new_password TEXT, new_full_name TEXT)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions, auth
AS $$
DECLARE
  new_user_id UUID;
  clean_email TEXT := lower(trim(new_email));
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Caller is not a master administrator';
  END IF;
  IF clean_email IS NULL OR clean_email = '' THEN RAISE EXCEPTION 'Email is required'; END IF;
  IF new_password IS NULL OR length(new_password) < 6 THEN
    RAISE EXCEPTION 'Password must be at least 6 characters';
  END IF;
  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = clean_email) THEN
    RAISE EXCEPTION 'An account with this email already exists. Use "Transfer to existing user" instead.';
  END IF;

  new_user_id := gen_random_uuid();

  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) VALUES (
    new_user_id, '00000000-0000-0000-0000-000000000000'::uuid, clean_email,
    crypt(new_password, gen_salt('bf')), NOW(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    jsonb_build_object('full_name', new_full_name, 'owner_name', new_full_name),
    'authenticated', 'authenticated', NOW(), NOW(),
    '', '', '', ''
  );

  -- Any other token columns this Supabase version has.
  PERFORM public.auth_fill_empty_tokens(new_user_id);

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (
    gen_random_uuid(), new_user_id,
    jsonb_build_object('sub', new_user_id::text, 'email', clean_email, 'email_verified', true),
    'email', new_user_id::text, NOW(), NOW(), NOW()
  );

  RETURN new_user_id;
END;
$$;

-- 4. Editing an owner: same email rules, and never leave empty token columns behind.
CREATE OR REPLACE FUNCTION public.admin_update_user(target_user_id UUID, new_email TEXT, new_password TEXT DEFAULT NULL, new_full_name TEXT DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions, auth
AS $$
DECLARE
  clean_email TEXT := NULLIF(lower(trim(COALESCE(new_email, ''))), '');
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Caller is not a master administrator';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = target_user_id) THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  IF clean_email IS NOT NULL AND EXISTS (
    SELECT 1 FROM auth.users WHERE lower(email) = clean_email AND id <> target_user_id
  ) THEN
    RAISE EXCEPTION 'Another account already uses this email';
  END IF;
  IF new_password IS NOT NULL AND new_password <> '' AND length(new_password) < 6 THEN
    RAISE EXCEPTION 'Password must be at least 6 characters';
  END IF;

  UPDATE auth.users SET
    email = COALESCE(clean_email, email),
    raw_user_meta_data = CASE WHEN new_full_name IS NOT NULL AND new_full_name <> ''
      THEN COALESCE(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', new_full_name, 'owner_name', new_full_name)
      ELSE raw_user_meta_data END,
    updated_at = NOW()
  WHERE id = target_user_id;

  IF clean_email IS NOT NULL THEN
    UPDATE auth.identities
    SET identity_data = COALESCE(identity_data, '{}'::jsonb) || jsonb_build_object('sub', target_user_id::text, 'email', clean_email),
        updated_at = NOW()
    WHERE user_id = target_user_id AND provider = 'email';
  END IF;

  IF new_password IS NOT NULL AND new_password <> '' THEN
    UPDATE auth.users SET encrypted_password = crypt(new_password, gen_salt('bf')), updated_at = NOW()
    WHERE id = target_user_id;
  END IF;

  PERFORM public.auth_fill_empty_tokens(target_user_id);
  RETURN true;
END;
$$;
