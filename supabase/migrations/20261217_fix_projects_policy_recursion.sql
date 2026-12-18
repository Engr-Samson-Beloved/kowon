-- Public discovery reads open projects. The previous SELECT policy queried proposals,
-- whose own policies queried projects, causing PostgreSQL error 42P17.
ALTER POLICY "Open projects are publicly viewable" ON public.projects
  USING (status = 'open' OR auth.uid() = client_id OR public.is_admin());
