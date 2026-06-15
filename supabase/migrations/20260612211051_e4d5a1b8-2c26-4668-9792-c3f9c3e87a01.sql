
CREATE OR REPLACE FUNCTION public.ensure_user_bootstrap()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  u_email text;
  u_meta jsonb;
  display_name text;
  base_slug text;
  final_slug text;
  ws_id uuid;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  SELECT email, raw_user_meta_data INTO u_email, u_meta FROM auth.users WHERE id = uid;
  display_name := COALESCE(u_meta->>'full_name', split_part(u_email, '@', 1));

  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (uid, u_email, display_name, u_meta->>'avatar_url')
  ON CONFLICT (id) DO NOTHING;

  SELECT workspace_id INTO ws_id FROM public.workspace_members WHERE user_id = uid LIMIT 1;
  IF ws_id IS NOT NULL THEN
    RETURN ws_id;
  END IF;

  base_slug := regexp_replace(lower(coalesce(display_name, 'workspace')), '[^a-z0-9]+', '-', 'g');
  base_slug := trim(both '-' from base_slug);
  IF base_slug = '' THEN base_slug := 'workspace'; END IF;
  final_slug := base_slug || '-' || substr(replace(uid::text, '-', ''), 1, 6);

  INSERT INTO public.workspaces (name, slug, organization_name, owner_id)
  VALUES (display_name || '''s Workspace', final_slug, display_name || '''s Org', uid)
  RETURNING id INTO ws_id;

  INSERT INTO public.workspace_members (workspace_id, user_id, role)
  VALUES (ws_id, uid, 'owner');

  RETURN ws_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_user_bootstrap() TO authenticated;

-- Backfill the existing test user
DO $$
DECLARE
  r record;
  ws_id uuid;
  display_name text;
  base_slug text;
  final_slug text;
BEGIN
  FOR r IN SELECT u.id, u.email, u.raw_user_meta_data FROM auth.users u
           LEFT JOIN public.profiles p ON p.id = u.id
           WHERE p.id IS NULL
  LOOP
    display_name := COALESCE(r.raw_user_meta_data->>'full_name', split_part(r.email, '@', 1));
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (r.id, r.email, display_name, r.raw_user_meta_data->>'avatar_url')
    ON CONFLICT (id) DO NOTHING;

    IF NOT EXISTS (SELECT 1 FROM public.workspace_members WHERE user_id = r.id) THEN
      base_slug := regexp_replace(lower(coalesce(display_name, 'workspace')), '[^a-z0-9]+', '-', 'g');
      base_slug := trim(both '-' from base_slug);
      IF base_slug = '' THEN base_slug := 'workspace'; END IF;
      final_slug := base_slug || '-' || substr(replace(r.id::text, '-', ''), 1, 6);

      INSERT INTO public.workspaces (name, slug, organization_name, owner_id)
      VALUES (display_name || '''s Workspace', final_slug, display_name || '''s Org', r.id)
      RETURNING id INTO ws_id;

      INSERT INTO public.workspace_members (workspace_id, user_id, role)
      VALUES (ws_id, r.id, 'owner');
    END IF;
  END LOOP;
END $$;
