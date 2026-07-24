-- Migration: Add secure administrative RPC functions for user account creation, credentials update, and password resets
-- Date: 2026-07-25

-- 1. Create a secure RPC function to create a new user profile from the admin context
CREATE OR REPLACE FUNCTION public.admin_create_user(
  new_email TEXT,
  new_password TEXT,
  new_full_name TEXT
)
RETURNS UUID AS $$
DECLARE
  new_user_id UUID;
  encrypted_pass TEXT;
BEGIN
  -- Validate caller is an administrator
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Caller is not a master administrator';
  END IF;

  -- Validate input parameters
  IF new_email IS NULL OR new_email = '' THEN
    RAISE EXCEPTION 'Email is required';
  END IF;
  IF new_password IS NULL OR new_password = '' THEN
    RAISE EXCEPTION 'Password is required';
  END IF;

  -- Hash password using bcrypt (pgcrypto bf algorithm)
  encrypted_pass := crypt(new_password, gen_salt('bf'));
  new_user_id := gen_random_uuid();

  -- Insert user into auth.users schema
  INSERT INTO auth.users (
    id,
    instance_id,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    aud,
    role,
    created_at,
    updated_at
  )
  VALUES (
    new_user_id,
    '00000000-0000-0000-0000-000000000000'::uuid,
    new_email,
    encrypted_pass,
    NOW(),
    NOW(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    json_build_object('full_name', new_full_name, 'owner_name', new_full_name),
    'authenticated',
    'authenticated',
    NOW(),
    NOW()
  );

  -- Insert identity into auth.identities schema so GoTrue recognizes the user
  INSERT INTO auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
  )
  VALUES (
    new_user_id::text,
    new_user_id,
    json_build_object('sub', new_user_id::text, 'email', new_email)::jsonb,
    'email',
    new_user_id::text, -- GoTrue uses user_id as provider_id for email provider
    NOW(),
    NOW(),
    NOW()
  );

  RETURN new_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Create a secure RPC function to update user credentials from the admin context
CREATE OR REPLACE FUNCTION public.admin_update_user(
  target_user_id UUID,
  new_email TEXT,
  new_password TEXT DEFAULT NULL,
  new_full_name TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  encrypted_pass TEXT;
BEGIN
  -- Validate caller is an administrator
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Caller is not a master administrator';
  END IF;

  -- Validate target user exists
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = target_user_id) THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  -- Update email and raw_user_meta_data in auth.users
  UPDATE auth.users
  SET 
    email = COALESCE(new_email, email),
    raw_user_meta_data = CASE 
      WHEN new_full_name IS NOT NULL AND new_full_name <> '' THEN 
        raw_user_meta_data || jsonb_build_object('full_name', new_full_name, 'owner_name', new_full_name)
      ELSE 
        raw_user_meta_data
      END,
    updated_at = NOW()
  WHERE id = target_user_id;

  -- Update identity details in auth.identities
  UPDATE auth.identities
  SET 
    identity_data = json_build_object('sub', target_user_id::text, 'email', new_email)::jsonb,
    updated_at = NOW()
  WHERE user_id = target_user_id AND provider = 'email';

  -- If new password is provided, encrypt and update it
  IF new_password IS NOT NULL AND new_password <> '' THEN
    encrypted_pass := crypt(new_password, gen_salt('bf'));
    UPDATE auth.users
    SET 
      encrypted_password = encrypted_pass,
      updated_at = NOW()
    WHERE id = target_user_id;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
