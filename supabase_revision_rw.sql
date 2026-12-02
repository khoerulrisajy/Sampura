-- ============================================================================
-- MIGRASI WILAYAH RT -> RW (IN-PLACE, ZERO DATA LOSS, TANPA TABEL BARU)
-- ============================================================================

ALTER TABLE public.rt_areas RENAME TO rw_areas;

UPDATE public.rw_areas
SET rw_number = 'RW 01', area_name = 'Taman Sari & Taman Sari Hijau'
WHERE rt_number = 'RT 01';

UPDATE public.rw_areas
SET rw_number = 'RW 02', area_name = 'Tiban Harmoni & Tiban Palem'
WHERE rt_number = 'RT 02';

UPDATE public.rw_areas
SET rw_number = 'RW 03', area_name = 'Tiban Housing & New Tiban Housing'
WHERE rt_number = 'RT 03';

UPDATE public.rw_areas
SET rw_number = 'RW 04', area_name = 'Villa Alam Lestari & Delta Villa'
WHERE rt_number = 'RT 04';

ALTER TABLE public.rw_areas DROP COLUMN IF EXISTS rt_number;
ALTER TABLE public.rw_areas DROP CONSTRAINT IF EXISTS rw_areas_rw_number_key;
ALTER TABLE public.rw_areas ADD CONSTRAINT rw_areas_rw_number_key UNIQUE (rw_number);

INSERT INTO public.rw_areas (rw_number, area_name) VALUES
  ('RW 05', 'Mutiara View & Tiban Impian'),
  ('RW 06', 'Glory Royal Residence & Tiban Bukit Asri')
ON CONFLICT (rw_number) DO UPDATE SET area_name = EXCLUDED.area_name;

ALTER TABLE public.reports RENAME COLUMN rt_id TO rw_id;
ALTER INDEX IF EXISTS public.idx_reports_rt_id RENAME TO idx_reports_rw_id;

DROP POLICY IF EXISTS "Publik dapat melihat daftar RT" ON public.rw_areas;
DROP POLICY IF EXISTS "Admin RW dapat mengelola RT" ON public.rw_areas;
DROP POLICY IF EXISTS "Publik dapat melihat daftar RW" ON public.rw_areas;
DROP POLICY IF EXISTS "Admin RW dapat mengelola RW" ON public.rw_areas;

CREATE POLICY "Publik dapat melihat daftar RW"
  ON public.rw_areas FOR SELECT
  USING (true);

CREATE POLICY "Admin RW dapat mengelola RW"
  ON public.rw_areas FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin_rw')
  WITH CHECK (public.get_my_role() = 'admin_rw');

ALTER TABLE public.collection_schedules
  ADD COLUMN IF NOT EXISTS rw_id UUID REFERENCES public.rw_areas(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_schedules_rw_id ON public.collection_schedules(rw_id);

DROP FUNCTION IF EXISTS public.submit_public_report(UUID, UUID, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, TEXT, TEXT, TEXT[]);

CREATE FUNCTION public.submit_public_report(
  p_rw_id UUID,
  p_category_id UUID,
  p_title TEXT,
  p_description TEXT,
  p_address TEXT,
  p_latitude NUMERIC,
  p_longitude NUMERIC,
  p_reporter_name TEXT DEFAULT NULL,
  p_reporter_phone TEXT DEFAULT NULL,
  p_image_urls TEXT[] DEFAULT ARRAY[]::TEXT[]
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_report_id UUID;
  v_report_number TEXT;
  v_access_code TEXT;
  v_img_url TEXT;
BEGIN
  IF array_length(p_image_urls, 1) IS NOT NULL AND array_length(p_image_urls, 1) > 5 THEN
    RAISE EXCEPTION 'Maksimal hanya dapat mengunggah 5 foto bukti.';
  END IF;

  LOOP
    v_report_number := 'LPR-' || to_char(now(), 'YYYYMMDD') || '-' || lpad((floor(random() * 9000) + 1000)::text, 4, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.reports WHERE report_number = v_report_number);
  END LOOP;

  v_access_code := upper(substr(replace(encode(gen_random_bytes(6), 'base64'), '/', 'X'), 1, 6));

  INSERT INTO public.reports (
    report_number, rw_id, category_id, reporter_name, reporter_phone,
    title, description, address, latitude, longitude, status
  ) VALUES (
    v_report_number, p_rw_id, p_category_id, nullif(trim(p_reporter_name), ''), nullif(trim(p_reporter_phone), ''),
    trim(p_title), trim(p_description), trim(p_address), p_latitude, p_longitude, 'Menunggu'
  ) RETURNING id INTO v_report_id;

  INSERT INTO public.report_access_tokens (report_id, token_hash)
  VALUES (v_report_id, crypt(v_access_code, gen_salt('bf')));

  IF array_length(p_image_urls, 1) IS NOT NULL THEN
    FOREACH v_img_url IN ARRAY p_image_urls LOOP
      INSERT INTO public.report_images (report_id, image_url)
      VALUES (v_report_id, v_img_url);
    END LOOP;
  END IF;

  INSERT INTO public.report_status_history (
    report_id, old_status, new_status, public_note
  ) VALUES (
    v_report_id, NULL, 'Menunggu', 'Laporan berhasil diterima oleh sistem dan menunggu pemeriksaan Admin RW.'
  );

  RETURN jsonb_build_object(
    'report_id', v_report_id,
    'report_number', v_report_number,
    'access_code', v_access_code,
    'status', 'Menunggu'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_public_report_status(
  p_report_number TEXT,
  p_access_code TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_clean_number TEXT;
  v_clean_code TEXT;
  v_report RECORD;
  v_images JSONB;
  v_history JSONB;
  v_verified_by_code BOOLEAN := false;
BEGIN
  v_clean_number := upper(trim(coalesce(p_report_number, '')));
  v_clean_code := nullif(upper(trim(coalesce(p_access_code, ''))), '');

  IF length(v_clean_number) < 5 THEN
    RAISE EXCEPTION 'Laporan tidak ditemukan. Periksa kembali nomor laporan Anda.';
  END IF;

  SELECT
    r.id, r.report_number, r.title, r.description, r.address,
    r.latitude, r.longitude, r.status, r.rejection_reason,
    r.created_at, r.updated_at,
    c.name AS category_name,
    rw.rw_number, rw.area_name,
    rat.token_hash
  INTO v_report
  FROM public.reports r
  JOIN public.categories c ON c.id = r.category_id
  JOIN public.rw_areas rw ON rw.id = r.rw_id
  LEFT JOIN public.report_access_tokens rat ON rat.report_id = r.id
  WHERE upper(trim(r.report_number)) = v_clean_number;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Laporan tidak ditemukan. Periksa kembali nomor laporan Anda.';
  END IF;

  IF v_clean_code IS NOT NULL THEN
    IF v_report.token_hash IS NULL OR v_report.token_hash <> crypt(v_clean_code, v_report.token_hash) THEN
      RAISE EXCEPTION 'Kode akses tidak sesuai dengan nomor laporan tersebut.';
    END IF;
    v_verified_by_code := true;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'image_url', image_url)), '[]'::jsonb)
  INTO v_images
  FROM public.report_images
  WHERE report_id = v_report.id;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', id,
        'old_status', old_status,
        'new_status', new_status,
        'public_note', public_note,
        'created_at', created_at
      ) ORDER BY created_at ASC
    ),
    '[]'::jsonb
  )
  INTO v_history
  FROM public.report_status_history
  WHERE report_id = v_report.id;

  RETURN jsonb_build_object(
    'report_number', v_report.report_number,
    'title', v_report.title,
    'category_name', v_report.category_name,
    'rw_number', v_report.rw_number,
    'area_name', v_report.area_name,
    'description', v_report.description,
    'address', v_report.address,
    'latitude', v_report.latitude,
    'longitude', v_report.longitude,
    'status', v_report.status,
    'rejection_reason', v_report.rejection_reason,
    'created_at', v_report.created_at,
    'updated_at', v_report.updated_at,
    'images', v_images,
    'history', v_history,
    'verified_by_code', v_verified_by_code
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_public_report(UUID, UUID, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, TEXT, TEXT, TEXT[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_report_status(TEXT, TEXT) TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
