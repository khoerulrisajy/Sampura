-- ============================================================================
-- MIGRASI REVISI V2 - SAMPURA
-- 1. Standardisasi 6 Status Laporan & Alur Transisi Resmi
-- 2. Perubahan Format Nomor Laporan Baru (SMP -> LPR) tanpa mengubah data lama
-- 3. Perbaikan Privasi RPC Pencarian Publik (Cek Status) tanpa ekspos data pribadi
--
-- Jalankan file ini di SQL Editor Dashboard Supabase.
-- Aman dijalankan ulang (idempotent) dan TIDAK membuat tabel baru.
-- ============================================================================

-- 1. PERBARUI CONSTRAINT STATUS & MIGRASI DATA STATUS LAMA (TANPA MENGUBAH ID / NOMOR SMP)
ALTER TABLE public.reports
  DROP CONSTRAINT IF EXISTS reports_status_check;

UPDATE public.reports
SET status = 'Menunggu'
WHERE status = 'Menunggu Verifikasi';

UPDATE public.reports
SET status = 'Diteruskan'
WHERE status = 'Diteruskan ke Pemerintah';

UPDATE public.report_status_history
SET old_status = 'Menunggu'
WHERE old_status = 'Menunggu Verifikasi';

UPDATE public.report_status_history
SET new_status = 'Menunggu'
WHERE new_status = 'Menunggu Verifikasi';

UPDATE public.report_status_history
SET old_status = 'Diteruskan'
WHERE old_status = 'Diteruskan ke Pemerintah';

UPDATE public.report_status_history
SET new_status = 'Diteruskan'
WHERE new_status = 'Diteruskan ke Pemerintah';

ALTER TABLE public.reports
  ALTER COLUMN status SET DEFAULT 'Menunggu';

ALTER TABLE public.reports
  ADD CONSTRAINT reports_status_check CHECK (
    status IN (
      'Menunggu',
      'Diverifikasi',
      'Diteruskan',
      'Dalam Penanganan',
      'Selesai',
      'Ditolak'
    )
  );

-- 2. PERBARUI RPC submit_public_report: AWALAN LPR- & STATUS AWAL "Menunggu"
CREATE OR REPLACE FUNCTION public.submit_public_report(
  p_rt_id UUID,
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

  -- Generate nomor laporan unik dengan awalan LPR-YYYYMMDD-XXXX
  LOOP
    v_report_number := 'LPR-' || to_char(now(), 'YYYYMMDD') || '-' || lpad((floor(random() * 9000) + 1000)::text, 4, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.reports WHERE report_number = v_report_number);
  END LOOP;

  v_access_code := upper(substr(replace(encode(gen_random_bytes(6), 'base64'), '/', 'X'), 1, 6));

  INSERT INTO public.reports (
    report_number, rt_id, category_id, reporter_name, reporter_phone,
    title, description, address, latitude, longitude, status
  ) VALUES (
    v_report_number, p_rt_id, p_category_id, nullif(trim(p_reporter_name), ''), nullif(trim(p_reporter_phone), ''),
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

-- 3. PERBARUI RPC get_public_report_status: PENCARIAN PERSIS (EXACT MATCH) & PRIVASI TERJAGA
-- Mendukung format baru (LPR-...) maupun lama (SMP-...).
-- Tidak pernah mengembalikan reporter_name, reporter_phone, atau internal_note.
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

  -- Tolak pencarian kosong atau terlalu pendek untuk mencegah enumerasi
  IF length(v_clean_number) < 5 THEN
    RAISE EXCEPTION 'Laporan tidak ditemukan. Periksa kembali nomor laporan Anda.';
  END IF;

  SELECT
    r.id, r.report_number, r.title, r.description, r.address,
    r.latitude, r.longitude, r.status, r.rejection_reason,
    r.created_at, r.updated_at,
    c.name AS category_name,
    rt.rt_number, rt.rw_number, rt.area_name,
    rat.token_hash
  INTO v_report
  FROM public.reports r
  JOIN public.categories c ON c.id = r.category_id
  JOIN public.rt_areas rt ON rt.id = r.rt_id
  LEFT JOIN public.report_access_tokens rat ON rat.report_id = r.id
  WHERE upper(trim(r.report_number)) = v_clean_number;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Laporan tidak ditemukan. Periksa kembali nomor laporan Anda.';
  END IF;

  -- Jika kode akses diisi, verifikasi hash bcrypt-nya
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
    'rt_number', v_report.rt_number,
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

-- 4. PERBARUI RPC admin_update_report_status: VALIDASI ALUR 6 STATUS & CATAT RIWAYAT
CREATE OR REPLACE FUNCTION public.admin_update_report_status(
  p_report_id UUID,
  p_new_status TEXT,
  p_public_note TEXT DEFAULT NULL,
  p_internal_note TEXT DEFAULT NULL,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_status TEXT;
  v_default_note TEXT;
BEGIN
  IF public.get_my_role() <> 'admin_rw' THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya Admin RW yang dapat memperbarui status laporan.';
  END IF;

  IF p_new_status NOT IN ('Menunggu', 'Diverifikasi', 'Diteruskan', 'Dalam Penanganan', 'Selesai', 'Ditolak') THEN
    RAISE EXCEPTION 'Status tidak valid: %', p_new_status;
  END IF;

  SELECT status INTO v_old_status FROM public.reports WHERE id = p_report_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data laporan tidak ditemukan.';
  END IF;

  IF p_new_status = 'Ditolak' AND (p_rejection_reason IS NULL OR length(trim(p_rejection_reason)) = 0) THEN
    RAISE EXCEPTION 'Alasan penolakan wajib diisi ketika menolak laporan.';
  END IF;

  v_default_note := CASE p_new_status
    WHEN 'Menunggu' THEN 'Status laporan dikembalikan ke Menunggu untuk pemeriksaan ulang Admin RW.'
    WHEN 'Diverifikasi' THEN 'Laporan telah diperiksa dan dinyatakan valid oleh Admin RW.'
    WHEN 'Diteruskan' THEN 'Laporan valid telah diteruskan kepada petugas atau instansi pemerintah terkait.'
    WHEN 'Dalam Penanganan' THEN 'Petugas atau pemerintah terkait sedang menindaklanjuti laporan di lapangan.'
    WHEN 'Selesai' THEN 'Permasalahan sampah telah selesai ditangani.'
    WHEN 'Ditolak' THEN 'Laporan ditolak: ' || trim(p_rejection_reason)
    ELSE NULL
  END;

  UPDATE public.reports
  SET
    status = p_new_status,
    rejection_reason = CASE WHEN p_new_status = 'Ditolak' THEN trim(p_rejection_reason) ELSE NULL END,
    forwarded_at = CASE WHEN p_new_status = 'Diteruskan' AND forwarded_at IS NULL THEN now() ELSE forwarded_at END,
    forwarded_by = CASE WHEN p_new_status = 'Diteruskan' AND forwarded_by IS NULL THEN auth.uid() ELSE forwarded_by END
  WHERE id = p_report_id;

  INSERT INTO public.report_status_history (
    report_id, old_status, new_status, public_note, internal_note, changed_by
  ) VALUES (
    p_report_id,
    v_old_status,
    p_new_status,
    coalesce(nullif(trim(p_public_note), ''), v_default_note),
    nullif(trim(p_internal_note), ''),
    auth.uid()
  );
END;
$$;

-- Pastikan izin eksekusi RPC diberikan dengan tepat
GRANT EXECUTE ON FUNCTION public.submit_public_report(UUID, UUID, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, TEXT, TEXT, TEXT[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_report_status(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_report_status(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated;
