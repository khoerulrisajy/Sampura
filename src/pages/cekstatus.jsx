import React, { useState, useEffect, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  Calendar,
  MapPin,
  Tag,
  Check,
  Clock,
  Truck,
  ShieldCheck,
  AlertCircle,
  XCircle,
  Loader2,
  X,
  ArrowLeft,
  ImageIcon,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import StatusBadge from '../components/StatusBadge'
import { formatCategoryName } from '../lib/categoryUtils'
import { STATUS_PROGRESS_FLOW, normalizeStatus } from '../lib/statusUtils'

export default function CekStatus() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialNumber = searchParams.get('nomor') || searchParams.get('id') || ''

  const [reportNumberInput, setReportNumberInput] = useState(initialNumber)
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [zoomImage, setZoomImage] = useState(null)

  const searchReport = useCallback(async (rawNumber) => {
    const cleanNumber = (rawNumber || '').trim().toUpperCase()
    setErrorMsg(null)

    if (!cleanNumber) {
      setErrorMsg('Silakan masukkan nomor laporan Anda terlebih dahulu.')
      setReport(null)
      setHasSearched(false)
      return
    }

    setLoading(true)
    setHasSearched(true)

    try {
      const { data, error } = await supabase.rpc('get_public_report_status', {
        p_report_number: cleanNumber,
      })

      if (error) {
        setReport(null)
        setErrorMsg(
          error.message ||
            'Laporan tidak ditemukan. Periksa kembali nomor laporan Anda.'
        )
        return
      }

      if (!data) {
        setReport(null)
        setErrorMsg('Laporan tidak ditemukan. Periksa kembali nomor laporan Anda.')
        return
      }

      setReport(data)
    } catch (err) {
      console.error('Error searching report:', err)
      setReport(null)
      setErrorMsg('Laporan tidak ditemukan. Periksa kembali nomor laporan Anda.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialNumber) {
      setReportNumberInput(initialNumber)
      searchReport(initialNumber)
    }
  }, [initialNumber, searchReport])

  const handleSubmit = (e) => {
    e.preventDefault()
    const clean = reportNumberInput.trim().toUpperCase()
    setReportNumberInput(clean)
    if (clean) {
      setSearchParams({ nomor: clean })
    } else {
      setSearchParams({})
    }
    searchReport(clean)
  }

  const handleReset = () => {
    setReport(null)
    setErrorMsg(null)
    setHasSearched(false)
    setReportNumberInput('')
    setSearchParams({})
  }

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    const d = new Date(dateString)
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  }

  const formatDateTime = (dateString) => {
    if (!dateString) return '-'
    const d = new Date(dateString)
    return (
      d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB'
    )
  }

  const normalizedStatus = report ? normalizeStatus(report.status) : null
  const isRejected = normalizedStatus === 'Ditolak'
  const activeStepIndex = normalizedStatus
    ? STATUS_PROGRESS_FLOW.indexOf(normalizedStatus)
    : -1

  const reportImages = Array.isArray(report?.images) ? report.images : []
  const reportHistory = Array.isArray(report?.history) ? report.history : []

  // Helper untuk mencari tanggal kapan suatu tahap tercapai dari riwayat
  const getStepTimestamp = (stepName) => {
    const matched = reportHistory.find(
      (h) => normalizeStatus(h.new_status) === stepName
    )
    if (matched) return formatDateTime(matched.created_at)
    if (stepName === 'Menunggu' && report?.created_at) {
      return formatDateTime(report.created_at)
    }
    return null
  }

  return (
    <div className="bg-[#DDF2E5]/50 min-h-[calc(100vh-80px)] py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header & Kotak Pencarian Privasi */}
        <div className="bg-white rounded-3xl border border-[#C7D8CF]/70 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DDF2E5] text-[#064E46] text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Pencarian Privat Berdasarkan Nomor Laporan</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#064E46] tracking-tight">
              Cek Status Laporan
            </h1>
            <p className="text-xs sm:text-sm text-[#55766B] leading-relaxed">
              Masukkan nomor laporan Anda (format baru{' '}
              <span className="font-mono font-semibold text-[#064E46]">LPR-...</span>{' '}
              maupun nomor lama{' '}
              <span className="font-mono font-semibold text-[#064E46]">SMP-...</span>
              ) untuk melihat detail dan perkembangan penanganan laporan.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
          >
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Masukkan nomor laporan (contoh: LPR-20261201-1234)"
                value={reportNumberInput}
                onChange={(e) => setReportNumberInput(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-full bg-[#F8FAF9] border border-[#C7D8CF] text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 font-mono focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#064E46]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#064E46] hover:bg-[#0B594E] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer shrink-0"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>Cari Laporan</span>
            </button>
          </form>

          <p className="text-[11px] text-[#55766B]/90 flex items-start gap-2 pt-1">
            <ShieldCheck className="w-4 h-4 text-[#176B50] shrink-0 mt-0.5" />
            <span>
              Demi menjaga privasi masyarakat, daftar laporan warga lain tidak ditampilkan. Hanya laporan yang sesuai dengan nomor laporan yang Anda masukkan yang akan ditampilkan tanpa mengekspos data pribadi pelapor.
            </span>
          </p>
        </div>

        {/* Status Loading */}
        {loading && (
          <div className="bg-white rounded-3xl border border-[#C7D8CF]/70 p-12 text-center space-y-3 shadow-xs">
            <Loader2 className="w-7 h-7 animate-spin text-[#064E46] mx-auto" />
            <p className="text-xs sm:text-sm text-[#55766B] font-medium">
              Mencari data laporan di sistem Sampura...
            </p>
          </div>
        )}

        {/* Pesan Tidak Ditemukan / Error */}
        {!loading && errorMsg && (
          <div className="bg-white rounded-3xl border border-red-200 p-8 text-center space-y-4 shadow-xs">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-gray-900">
                Laporan Tidak Ditemukan
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                {errorMsg}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-2 rounded-full border border-[#C7D8CF] text-xs font-bold text-[#064E46] hover:bg-[#F5F9F7] cursor-pointer"
              >
                Cari Nomor Lain
              </button>
              <Link
                to="/lapor"
                className="px-5 py-2 rounded-full bg-[#064E46] hover:bg-[#0B594E] text-white text-xs font-bold"
              >
                Buat Laporan Baru
              </Link>
            </div>
          </div>
        )}

        {/* Panduan Awal Sebelum Pencarian */}
        {!loading && !hasSearched && !report && !errorMsg && (
          <div className="bg-white/80 rounded-3xl border border-dashed border-[#C7D8CF] p-8 sm:p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#DDF2E5] text-[#064E46] flex items-center justify-center mx-auto">
              <Search className="w-6 h-6" />
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[#064E46]">
              Masukkan Nomor Laporan untuk Memulai Pencarian
            </h2>
            <p className="text-xs text-[#55766B] max-w-md mx-auto leading-relaxed">
              Nomor laporan diberikan segera setelah Anda mengirim pengaduan di halaman{' '}
              <Link to="/lapor" className="font-bold text-[#064E46] hover:underline">
                Lapor Sampah
              </Link>
              . Masukkan nomor tersebut di kolom di atas untuk melihat status terkini.
            </p>
          </div>
        )}

        {/* Hasil Detail Laporan (Hanya tampil jika ditemukan) */}
        {!loading && report && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 text-xs font-bold text-[#064E46] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Cari Nomor Laporan Lain</span>
              </button>
              <span className="text-xs font-mono font-bold text-[#064E46] bg-white px-3.5 py-1 rounded-full border border-[#C7D8CF]">
                {report.report_number}
              </span>
            </div>

            {/* Banner Alasan Penolakan jika status Ditolak */}
            {isRejected && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3.5">
                <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-red-900">
                    Laporan Ditolak oleh Admin RW
                  </h3>
                  <p className="text-xs sm:text-sm text-red-700 leading-relaxed">
                    <strong>Alasan Penolakan:</strong>{' '}
                    {report.rejection_reason ||
                      'Laporan tidak memenuhi kriteria penanganan.'}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Kolom Kiri: Detail Informasi Laporan */}
              <div className="lg:col-span-7 bg-white rounded-3xl border border-[#C7D8CF]/70 p-6 sm:p-8 space-y-6 shadow-xs">
                {/* Header Judul, Status, Metadata */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-mono font-bold text-[#176B50] bg-[#E7F6ED] px-3 py-1 rounded-full">
                      {report.report_number}
                    </span>
                    <StatusBadge status={normalizedStatus} size="md" />
                  </div>

                  <h2 className="text-xl sm:text-2xl font-bold text-[#064E46] leading-snug">
                    {report.title}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-[#55766B]">
                    <div className="flex items-start gap-2 bg-[#F8FAF9] p-3 rounded-xl border border-[#C7D8CF]/50">
                      <Tag className="w-4 h-4 text-[#064E46] shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">
                          Jenis Sampah
                        </span>
                        <span className="font-semibold text-[#064E46]">
                          {formatCategoryName(report.category_name)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 bg-[#F8FAF9] p-3 rounded-xl border border-[#C7D8CF]/50">
                      <Calendar className="w-4 h-4 text-[#064E46] shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">
                          Tanggal Laporan
                        </span>
                        <span className="font-semibold text-[#064E46]">
                          {formatDate(report.created_at)}
                        </span>
                      </div>
                    </div>

                    <div className="sm:col-span-2 flex items-start gap-2 bg-[#F8FAF9] p-3 rounded-xl border border-[#C7D8CF]/50">
                      <MapPin className="w-4 h-4 text-[#064E46] shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">
                          Lokasi Kejadian
                        </span>
                        <span className="font-semibold text-[#064E46]">
                          {report.address}
                        </span>
                        {(report.rt_number || report.area_name) && (
                          <span className="block text-[11px] text-[#55766B] mt-0.5">
                            {report.rt_number}
                            {report.rw_number ? ` / ${report.rw_number}` : ''}
                            {report.area_name ? ` — ${report.area_name}` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Deskripsi Laporan */}
                <div className="space-y-1.5 border-t border-[#C7D8CF]/40 pt-4">
                  <h3 className="text-xs font-bold text-[#064E46] uppercase tracking-wide">
                    Deskripsi Laporan
                  </h3>
                  <p className="text-xs sm:text-sm text-[#064E46]/85 leading-relaxed whitespace-pre-line">
                    {report.description}
                  </p>
                </div>

                {/* Foto Laporan (Jika Tersedia) */}
                {reportImages.length > 0 && (
                  <div className="space-y-2.5 border-t border-[#C7D8CF]/40 pt-4">
                    <h3 className="text-xs font-bold text-[#064E46] uppercase tracking-wide flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4" />
                      <span>Foto Laporan ({reportImages.length})</span>
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {reportImages.map((img, i) => (
                        <button
                          key={img.id || i}
                          type="button"
                          onClick={() => setZoomImage(img.image_url)}
                          className="aspect-square rounded-2xl overflow-hidden border border-[#C7D8CF] hover:border-[#064E46] transition-all relative group cursor-pointer"
                        >
                          <img
                            src={img.image_url}
                            alt={`Foto bukti laporan ${i + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-[#064E46]/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[11px] font-semibold">
                            Perbesar
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Kolom Kanan: Stepper Progres & Riwayat Perkembangan */}
              <div className="lg:col-span-5 space-y-6">
                {/* Kartu Alur Status Penanganan */}
                <div className="bg-white rounded-3xl border border-[#C7D8CF]/70 p-6 sm:p-7 space-y-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-[#064E46]">
                      Status Penanganan
                    </h3>
                    <StatusBadge status={normalizedStatus} size="sm" />
                  </div>

                  {isRejected ? (
                    <div className="space-y-5 relative pl-8 border-l-2 border-red-200 ml-3">
                      <div className="relative">
                        <div className="absolute -left-[41px] top-0.5 w-6 h-6 rounded-full bg-[#064E46] text-white flex items-center justify-center text-xs shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                        <h4 className="text-xs font-bold text-[#064E46]">Menunggu</h4>
                        <span className="text-[10px] text-gray-400">
                          {formatDateTime(report.created_at)}
                        </span>
                      </div>
                      <div className="relative">
                        <div className="absolute -left-[41px] top-0.5 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center text-xs shadow-xs">
                          <XCircle className="w-3.5 h-3.5" />
                        </div>
                        <h4 className="text-xs font-bold text-red-700">Ditolak</h4>
                        <span className="text-[10px] text-gray-400">
                          {getStepTimestamp('Ditolak') || formatDateTime(report.updated_at)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-5 relative pl-8 border-l-2 border-[#C7D8CF]/70 ml-3">
                      {STATUS_PROGRESS_FLOW.map((step, index) => {
                        const completed = activeStepIndex >= index
                        const isCurrent = activeStepIndex === index
                        const timestamp = getStepTimestamp(step)

                        return (
                          <div key={step} className="relative">
                            <div
                              className={`absolute -left-[41px] top-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-xs ${
                                completed
                                  ? 'bg-[#064E46] text-white'
                                  : 'bg-white border-2 border-gray-300 text-gray-300'
                              } ${isCurrent ? 'ring-4 ring-[#DDF2E5]' : ''}`}
                            >
                              {completed ? (
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              ) : (
                                <span className="w-2 h-2 rounded-full bg-gray-300"></span>
                              )}
                            </div>
                            <div>
                              <h4
                                className={`text-xs font-bold ${
                                  completed ? 'text-[#064E46]' : 'text-gray-400'
                                }`}
                              >
                                {step}
                              </h4>
                              <span className="text-[10px] text-gray-400">
                                {completed && timestamp ? timestamp : 'Menunggu tahap ini'}
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Kartu Terima Kasih */}
                  <div className="bg-[#DDF2E5]/70 border border-[#C7D8CF]/60 rounded-2xl p-4 flex items-start gap-3">
                    <div className="text-[#064E46] mt-0.5 shrink-0">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5">
                      <h5 className="text-xs font-bold text-[#064E46]">
                        Terima kasih atas laporan Anda!
                      </h5>
                      <p className="text-[11px] text-[#064E46]/80 leading-relaxed font-normal">
                        {normalizedStatus === 'Selesai'
                          ? 'Laporan Anda telah selesai ditangani. Terima kasih telah menjaga kebersihan lingkungan.'
                          : isRejected
                          ? 'Silakan periksa alasan penolakan atau kirim laporan baru dengan data lengkap.'
                          : 'Laporan Anda sedang diproses secara terkoordinasi oleh Admin RW dan petugas terkait.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Kartu Riwayat Perkembangan (Catatan Publik saja, tanpa catatan internal) */}
                <div className="bg-white rounded-3xl border border-[#C7D8CF]/70 p-6 sm:p-7 space-y-4 shadow-xs">
                  <h3 className="text-sm font-bold text-[#064E46] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#064E46]" />
                    <span>Riwayat Perkembangan Laporan</span>
                  </h3>

                  {reportHistory.length === 0 ? (
                    <p className="text-xs text-gray-500">
                      Belum ada catatan pembaruan status.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {reportHistory.map((hist, idx) => (
                        <div
                          key={hist.id || idx}
                          className="bg-[#F8FAF9] border border-[#C7D8CF]/60 rounded-2xl p-3.5 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <StatusBadge
                              status={normalizeStatus(hist.new_status)}
                              size="sm"
                            />
                            <span className="text-[10px] text-gray-400">
                              {formatDateTime(hist.created_at)}
                            </span>
                          </div>
                          {hist.public_note && (
                            <p className="text-xs text-[#064E46]/85 leading-relaxed pt-0.5">
                              {hist.public_note}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Zoom Foto */}
      {zoomImage && (
        <div
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="relative max-w-3xl max-h-[85vh]">
            <button
              type="button"
              onClick={() => setZoomImage(null)}
              className="absolute -top-10 right-0 text-white hover:text-gray-200 cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={zoomImage}
              alt="Preview foto bukti laporan"
              className="max-w-full max-h-[80vh] rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  )
}
