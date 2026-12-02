import React, { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  Clock,
  ShieldCheck,
  XCircle,
  Send,
  PlayCircle,
  CheckCircle2,
  FileText,
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { formatCategoryName } from '../../lib/categoryUtils'
import { normalizeStatus } from '../../lib/statusUtils'
import StatusBadge from '../../components/StatusBadge'

export default function AdminDashboard() {
  const { profile } = useOutletContext() || {}
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    total: 0,
    menunggu: 0,
    diverifikasi: 0,
    diteruskan: 0,
    penanganan: 0,
    selesai: 0,
    ditolak: 0,
  })
  const [rwSummary, setRwSummary] = useState([])
  const [recentReports, setRecentReports] = useState([])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      const [repRes, rwRes] = await Promise.all([
        supabase
          .from('reports')
          .select(`
            id,
            report_number,
            title,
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

      const all = repRes.data || []
      const rwAreas = rwRes.data || []
      const counts = {
        total: all.length,
        menunggu: 0,
        diverifikasi: 0,
        diteruskan: 0,
        penanganan: 0,
        selesai: 0,
        ditolak: 0,
      }

      for (const r of all) {
        const st = normalizeStatus(r.status)
        if (st === 'Menunggu') counts.menunggu += 1
        else if (st === 'Diverifikasi') counts.diverifikasi += 1
        else if (st === 'Diteruskan') counts.diteruskan += 1
        else if (st === 'Dalam Penanganan') counts.penanganan += 1
        else if (st === 'Selesai') counts.selesai += 1
        else if (st === 'Ditolak') counts.ditolak += 1
      }

      const groupedByRw = rwAreas.map((rw) => ({
        ...rw,
        count: all.filter((r) => r.rw_id === rw.id).length,
      }))

      setStats(counts)
      setRwSummary(groupedByRw)
      setRecentReports(all.slice(0, 5))
    } catch (err) {
      console.error('Error fetching admin dashboard stats:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const statCards = [
    {
      label: 'Menunggu',
      count: stats.menunggu,
      color: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: Clock,
      filter: 'Menunggu',
      urgent: stats.menunggu > 0,
    },
    {
      label: 'Diverifikasi',
      count: stats.diverifikasi,
      color: 'bg-teal-50 text-teal-800 border-teal-200',
      icon: ShieldCheck,
      filter: 'Diverifikasi',
    },
    {
      label: 'Diteruskan',
      count: stats.diteruskan,
      color: 'bg-blue-50 text-blue-800 border-blue-200',
      icon: Send,
      filter: 'Diteruskan',
    },
    {
      label: 'Dalam Penanganan',
      count: stats.penanganan,
      color: 'bg-purple-50 text-purple-800 border-purple-200',
      icon: PlayCircle,
      filter: 'Dalam Penanganan',
    },
    {
      label: 'Selesai',
      count: stats.selesai,
      color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: CheckCircle2,
      filter: 'Selesai',
    },
    {
      label: 'Ditolak',
      count: stats.ditolak,
      color: 'bg-red-50 text-red-700 border-red-200',
      icon: XCircle,
      filter: 'Ditolak',
    },
  ]

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#064E46] to-[#0B594E] rounded-3xl p-6 sm:p-8 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-emerald-300 block">
            Portal Pengelolaan Admin RW Kota Batam
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Selamat Datang, {profile?.full_name || 'Admin RW'}!
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-xl">
            Pantau, verifikasi, dan teruskan pengaduan sampah warga sesuai alur penanganan resmi.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchDashboardData}
          className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white px-5 py-2.5 rounded-full text-xs font-semibold backdrop-blur-xs transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan Data</span>
        </button>
      </div>

      {/* Urgent Notice if any report needs verification */}
      {stats.menunggu > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span className="text-xs sm:text-sm text-amber-900 font-medium">
              Ada <strong>{stats.menunggu} laporan warga</strong> berstatus{' '}
              <strong>Menunggu</strong> yang perlu segera Anda periksa dan verifikasi.
            </span>
          </div>
          <Link
            to="/admin/laporan?status=Menunggu"
            className="shrink-0 text-xs font-bold text-amber-900 hover:bg-amber-300 bg-amber-200 px-4 py-1.5 rounded-full transition-colors"
          >
            Periksa Laporan
          </Link>
        </div>
      )}

      {/* Ringkasan Dashboard: 7 Kartu (Semua Laporan + 6 Status Standar) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5">
        {/* Semua Laporan */}
        <Link
          to="/admin/laporan"
          className="bg-white border border-[#C7D8CF] rounded-2xl p-4 shadow-2xs hover:shadow-sm transition-all group flex flex-col justify-between col-span-2 sm:col-span-1"
        >
          <div className="flex items-center justify-between">
            <FileText className="w-4 h-4 text-[#064E46]" />
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-[#064E46] block group-hover:scale-105 transition-transform">
              {stats.total}
            </span>
            <span className="text-xs font-semibold text-[#064E46] block mt-0.5">
              Semua Laporan
            </span>
          </div>
        </Link>

        {statCards.map((c) => {
          const Icon = c.icon
          return (
            <Link
              key={c.label}
              to={`/admin/laporan?status=${encodeURIComponent(c.filter)}`}
              className={`border rounded-2xl p-4 shadow-2xs hover:shadow-sm transition-all group flex flex-col justify-between ${c.color}`}
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4" />
                {c.urgent && (
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                )}
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-black block group-hover:scale-105 transition-transform">
                  {c.count}
                </span>
                <span className="text-xs font-semibold block mt-0.5 line-clamp-1">
                  {c.label}
                </span>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Pengelompokan Laporan Berdasarkan Wilayah RW */}
      {rwSummary.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#C7D8CF]/80 shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#064E46]">
              Laporan Berdasarkan Wilayah RW
            </h2>
            <span className="text-[11px] text-gray-400">
              Klik RW untuk menyaring laporan
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {rwSummary.map((rw) => (
              <Link
                key={rw.id}
                to={`/admin/laporan?rw=${encodeURIComponent(rw.id)}`}
                className="p-3 rounded-xl border border-[#C7D8CF]/70 bg-[#F8FAF9] hover:bg-[#DDF2E5]/60 hover:border-[#064E46]/40 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#064E46]">
                    {rw.rw_number}
                  </span>
                  <span className="text-xs font-black px-2 py-0.5 rounded-full bg-white text-[#064E46] border border-[#C7D8CF]/70">
                    {rw.count}
                  </span>
                </div>
                <span className="text-[10px] text-[#55766B] line-clamp-1 mt-1 block">
                  {rw.area_name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent Reports Section */}
      <div className="bg-white rounded-2xl border border-[#C7D8CF]/80 shadow-xs p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 className="text-base font-bold text-[#064E46] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#064E46]" />
            <span>Laporan Terbaru Masuk</span>
          </h2>
          <Link
            to="/admin/laporan"
            className="text-xs font-semibold text-[#064E46] hover:text-[#0B594E] flex items-center gap-1 hover:underline"
          >
            <span>Lihat Semua Laporan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-12 text-center text-gray-400 text-xs">
            Memuat daftar laporan terbaru...
          </div>
        ) : recentReports.length === 0 ? (
          <div className="py-10 text-center text-gray-500 text-xs">
            Belum ada laporan pengaduan sampah yang masuk.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentReports.map((r) => (
              <div
                key={r.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/80 px-2 rounded-xl transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-gray-500">
                      {r.report_number}
                    </span>
                    <span className="text-xs text-gray-300">•</span>
                    <span className="text-xs font-semibold text-[#064E46]">
                      {r.rw_areas?.rw_number || 'RW'}
                    </span>
                    <span className="text-xs text-gray-300">•</span>
                    <span className="text-xs text-gray-500">
                      {formatCategoryName(r.categories?.name)}
                    </span>
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900 line-clamp-1">
                    {r.title}
                  </h3>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={r.status} size="sm" />
                  <Link
                    to={`/admin/laporan/${r.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#064E46] bg-[#DDF2E5]/70 hover:bg-[#DDF2E5] px-3.5 py-1.5 rounded-full transition-colors"
                  >
                    <span>Detail</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
