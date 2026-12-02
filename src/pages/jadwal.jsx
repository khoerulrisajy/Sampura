import React, { useEffect, useState } from 'react'
import { Calendar, Clock, MapPin, AlertCircle, RefreshCw } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

export default function Jadwal() {
  const [schedules, setSchedules] = useState([])
  const [rwList, setRwList] = useState([])
  const [selectedRwId, setSelectedRwId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchSchedules = async () => {
    setLoading(true)
    setError(null)
    try {
      const [rwRes, schedRes] = await Promise.all([
        supabase.from('rw_areas').select('id, rw_number, area_name').order('rw_number'),
        supabase
          .from('collection_schedules')
          .select('*, rw_areas (id, rw_number, area_name)')
          .eq('is_active', true)
          .order('area', { ascending: true }),
      ])

      if (schedRes.error) throw schedRes.error
      setRwList(rwRes.data || [])
      setSchedules(schedRes.data || [])
    } catch (err) {
      console.error('Error fetching schedules:', err)
      setError('Gagal memuat jadwal pengangkutan.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSchedules()
  }, [])

  const filteredSchedules = selectedRwId
    ? schedules.filter((item) => item.rw_id === selectedRwId)
    : schedules

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center max-w-2xl mx-auto mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#064E46]/10 text-[#064E46] text-xs font-semibold mb-3">
          <Calendar className="w-3.5 h-3.5" />
          <span>Informasi Operasional</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#064E46]">
          Jadwal Pengangkutan Sampah
        </h1>
        <p className="text-[#55766B] mt-2 text-sm sm:text-base">
          Informasi waktu rutin petugas kebersihan mengangkut sampah berdasarkan pembagian wilayah RW di Kota Batam.
        </p>
      </div>

      {/* Filter Wilayah RW */}
      {rwList.length > 0 && (
        <div className="max-w-md mx-auto mb-8">
          <label className="block text-xs font-bold text-[#064E46] mb-1.5">
            Pilih Wilayah RW
          </label>
          <select
            value={selectedRwId}
            onChange={(e) => setSelectedRwId(e.target.value)}
            className="w-full px-4 py-2.5 rounded-full bg-white border border-[#C7D8CF] text-xs font-semibold text-[#064E46] focus:outline-hidden focus:ring-2 focus:ring-[#064E46]"
          >
            <option value="">Semua Wilayah RW</option>
            {rwList.map((rw) => (
              <option key={rw.id} value={rw.id}>
                {rw.rw_number} - {rw.area_name}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-500">
          <RefreshCw className="w-8 h-8 animate-spin text-[#064E46] mb-3" />
          <p className="text-sm">Memuat data jadwal pengangkutan...</p>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center text-red-700 text-sm">
          {error}
        </div>
      ) : filteredSchedules.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#C7D8CF] p-10 text-center space-y-3">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-gray-800">
            Belum Ada Jadwal Pengangkutan Aktif
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            Belum ada jadwal pengangkutan aktif untuk wilayah RW yang dipilih.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredSchedules.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-6 border border-[#C7D8CF]/80 shadow-xs hover:border-[#064E46]/40 transition-colors"
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-5 h-5 text-[#064E46] shrink-0 mt-0.5" />
                  <div>
                    {item.rw_areas?.rw_number && (
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#DDF2E5] text-[#064E46] text-[10px] font-bold mb-1">
                        {item.rw_areas.rw_number}
                      </span>
                    )}
                    <h3 className="font-bold text-base text-[#064E46]">{item.area}</h3>
                  </div>
                </div>
                <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-1 rounded-full font-medium shrink-0">
                  Aktif
                </span>
              </div>
              <div className="space-y-2 text-sm text-gray-600 border-t border-gray-100 pt-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span className="font-medium text-gray-800">{item.day}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gray-400" />
                  <span>
                    {item.start_time?.slice(0, 5)} {item.end_time ? `- ${item.end_time?.slice(0, 5)} WIB` : 'WIB s/d Selesai'}
                  </span>
                </div>
                {item.description && (
                  <p className="text-xs text-gray-500 bg-[#F5F9F7] p-2.5 rounded-lg mt-2">
                    {item.description}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
