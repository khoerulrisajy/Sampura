import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, ChevronRight, XCircle, X, Loader2 } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { formatCategoryName } from '../../lib/categoryUtils'
import {
  REPORT_STATUSES,
  DEFAULT_PUBLIC_NOTES,
  normalizeStatus,
  getStatusSelectClasses,
} from '../../lib/statusUtils'

export default function LaporanList() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialStatus = searchParams.get('status') || ''
  const initialRw = searchParams.get('rw') || ''

  const [reports, setReports] = useState([])
  const [rwList, setRwList] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState(initialStatus)
  const [rwFilter, setRwFilter] = useState(initialRw)
  const [updatingId, setUpdatingId] = useState(null)

  // Modal penolakan wajib alasan jika Admin memilih Ditolak dari tabel
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')

  const fetchReports = async () => {
    setLoading(true)
    try {
      const [repRes, rwRes] = await Promise.all([
        supabase
          .from('reports')
          .select(`
            id,
            report_number,
            title,
            address,
            status,
            rw_id,
            created_at,
            rw_areas (id, rw_number, area_name),
            categories (name)
          `)
          .order('created_at', { ascending: false }),
        supabase
          .from('rw_areas')
          .select('id, rw_number, area_name')
          .order('rw_number'),
      ])

      if (repRes.error) throw repRes.error
      setReports(repRes.data || [])
      setRwList(rwRes.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReports()
  }, [])

  useEffect(() => {
    setStatusFilter(searchParams.get('status') || '')
    setRwFilter(searchParams.get('rw') || '')
  }, [searchParams])

  const updateUrlFilters = (nextStatus, nextRw) => {
    const params = {}
    if (nextStatus) params.status = nextStatus
    if (nextRw) params.rw = nextRw
    setSearchParams(params)
  }

  const handleFilterChange = (nextStatus) => {
    setStatusFilter(nextStatus)
    updateUrlFilters(nextStatus, rwFilter)
  }

  const handleRwFilterChange = (nextRw) => {
    setRwFilter(nextRw)
    updateUrlFilters(statusFilter, nextRw)
  }

  const executeStatusUpdate = async (reportId, newStatus, reason = null) => {
    setUpdatingId(reportId)
    try {
      const { error } = await supabase.rpc('admin_update_report_status', {
        p_report_id: reportId,
        p_new_status: newStatus,
        p_public_note:
          newStatus === 'Ditolak'
            ? `Laporan ditolak oleh Admin RW: ${reason}`
            : DEFAULT_PUBLIC_NOTES[newStatus] || null,
        p_internal_note: `Status diperbarui menjadi ${newStatus} melalui tabel Laporan Masuk.`,
        p_rejection_reason: reason,
      })

      if (error) throw error

      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status: newStatus } : r))
      )
      setRejectTarget(null)
      setRejectionReason('')
    } catch (err) {
      console.error(err)
      alert(err.message || 'Gagal memperbarui status laporan.')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleStatusSelectChange = (report, newStatus) => {
    const currentNormalized = normalizeStatus(report.status)
    if (newStatus === currentNormalized) return

    if (newStatus === 'Ditolak') {
      setRejectTarget(report)
      setRejectionReason('')
      return
    }

    executeStatusUpdate(report.id, newStatus)
  }

  const handleRejectConfirm = (e) => {
    e.preventDefault()
    if (!rejectionReason.trim()) {
      alert('Alasan penolakan wajib diisi!')
      return
    }
    if (rejectTarget) {
      executeStatusUpdate(rejectTarget.id, 'Ditolak', rejectionReason.trim())
    }
  }

  const rwScopedReports = rwFilter
    ? reports.filter((r) => r.rw_id === rwFilter)
    : reports

  const countByStatus = (targetStatus) =>
    rwScopedReports.filter((r) => normalizeStatus(r.status) === targetStatus).length

  const filteredReports = rwScopedReports.filter((r) => {
    const categoryLabel = formatCategoryName(r.categories?.name)
    const normalized = normalizeStatus(r.status)
    const query = searchQuery.trim().toLowerCase()

    const matchesSearch =
      !query ||
      r.report_number?.toLowerCase().includes(query) ||
      r.address?.toLowerCase().includes(query) ||
      r.rw_areas?.rw_number?.toLowerCase().includes(query) ||
      r.rw_areas?.area_name?.toLowerCase().includes(query) ||
      categoryLabel.toLowerCase().includes(query) ||
      r.title?.toLowerCase().includes(query)

    const matchesStatus = !statusFilter || normalized === statusFilter

    return matchesSearch && matchesStatus
  })

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    const d = new Date(dateString)
    return `${String(d.getDate()).padStart(2, '0')}/${String(
      d.getMonth() + 1
    ).padStart(2, '0')}/${d.getFullYear()}`
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Title & Subtitle */}
      <div>
        <h1 className="text-2xl font-bold text-[#064E46] tracking-tight">
          Laporan Masuk
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Kelola laporan sampah masyarakat berdasarkan wilayah RW dan alur penanganan Admin RW.
        </p>
      </div>

      {/* Quick Summary Pill Tabs (Konsisten 6 Status Standar) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleFilterChange('')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            statusFilter === ''
              ? 'bg-[#064E46] text-white shadow-2xs'
              : 'bg-white border border-[#C7D8CF] text-gray-600 hover:bg-gray-50'
          }`}
        >
          Semua Laporan ({rwScopedReports.length})
        </button>

        {REPORT_STATUSES.map((st) => {
          const active = statusFilter === st
          const count = countByStatus(st)
          return (
            <button
              key={st}
              type="button"
              onClick={() => handleFilterChange(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                active
                  ? 'bg-[#064E46] text-white border-[#064E46] shadow-2xs'
                  : 'bg-white border-[#C7D8CF] text-gray-700 hover:bg-[#F5F9F7]'
              }`}
            >
              {st} ({count})
            </button>
          )
        })}
      </div>

      {/* Filter and Search Bar (Pencarian + Filter Wilayah RW + Filter Status) */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nomor laporan (LPR/SMP), wilayah RW, lokasi, atau jenis sampah..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-[#C7D8CF] text-xs text-gray-800 placeholder:text-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#064E46]"
          />
        </div>

        <div className="w-full sm:w-52">
          <select
            value={rwFilter}
            onChange={(e) => handleRwFilterChange(e.target.value)}
            className="w-full px-4 py-2.5 rounded-full bg-white border border-[#C7D8CF] text-xs font-semibold text-gray-700 focus:outline-hidden focus:ring-2 focus:ring-[#064E46]"
          >
            <option value="">Semua Wilayah RW</option>
            {rwList.map((rw) => (
              <option key={rw.id} value={rw.id}>
                {rw.rw_number} - {rw.area_name}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-48">
          <select
            value={statusFilter}
            onChange={(e) => handleFilterChange(e.target.value)}
            className="w-full px-4 py-2.5 rounded-full bg-white border border-[#C7D8CF] text-xs font-semibold text-gray-700 focus:outline-hidden focus:ring-2 focus:ring-[#064E46]"
          >
            <option value="">Semua Status</option>
            {REPORT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl border border-[#C7D8CF]/80 overflow-hidden shadow-xs">
        {loading ? (
          <div className="py-16 text-center text-xs text-gray-400">
            Memuat data laporan masuk...
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="py-16 text-center text-xs text-gray-500">
            Tidak ada laporan yang sesuai kriteria pencarian.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F8FAF9] border-b border-[#C7D8CF] text-gray-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4 w-12 text-center">No</th>
                  <th className="py-3 px-4">Nomor Laporan</th>
                  <th className="py-3 px-4">Wilayah RW</th>
                  <th className="py-3 px-4">Jenis Sampah</th>
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7D8CF]/40 text-gray-700 font-medium">
                {filteredReports.map((r, i) => {
                  const num = i + 1
                  const currentStatus = normalizeStatus(r.status)
                  const jenis = formatCategoryName(r.categories?.name)
                  const lokasi = r.address || '-'
                  const tanggal = formatDate(r.created_at)

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-gray-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-4 text-center text-gray-500">
                        {num}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-900 whitespace-nowrap">
                        <Link
                          to={`/admin/laporan/${r.id}`}
                          className="hover:text-[#064E46] hover:underline"
                        >
                          {r.report_number}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E7F6ED] text-[#064E46]">
                          {r.rw_areas?.rw_number || 'RW'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">{jenis}</td>
                      <td className="py-3.5 px-4 max-w-xs truncate">{lokasi}</td>
                      <td className="py-3.5 px-4 text-gray-500 whitespace-nowrap">
                        {tanggal}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <select
                          value={currentStatus}
                          disabled={updatingId === r.id}
                          onChange={(e) =>
                            handleStatusSelectChange(r, e.target.value)
                          }
                          className={`px-3 py-1 rounded-full text-xs font-semibold border focus:outline-hidden cursor-pointer ${getStatusSelectClasses(
                            currentStatus
                          )} ${updatingId === r.id ? 'opacity-60' : ''}`}
                        >
                          {REPORT_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <Link
                          to={`/admin/laporan/${r.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#DDF2E5] hover:bg-[#c2e7d4] text-[#064E46] text-xs font-bold transition-all shadow-2xs"
                        >
                          <span>Detail</span>
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Alasan Penolakan (Jika Admin memilih Ditolak dari tabel) */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-base text-red-700 flex items-center gap-2">
                <XCircle className="w-5 h-5" />
                <span>Tolak Laporan ({rejectTarget.report_number})</span>
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRejectConfirm} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                  Alasan Penolakan (Wajib Diisi)
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Jelaskan alasan mengapa laporan ini ditolak (akan tampil ke masyarakat di halaman Cek Status)..."
                  className="w-full p-3 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-full cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={updatingId === rejectTarget.id}
                  className="px-5 py-2.5 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-full shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {updatingId === rejectTarget.id && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Konfirmasi Tolak</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
