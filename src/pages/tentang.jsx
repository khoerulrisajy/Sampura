import React, { useEffect, useState } from 'react'
import { Star, Eye, Heart, Calendar } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

const FALLBACK_RW_SCHEDULES = [
  { id: 'f1', hari: 'Senin', rwNumber: 'RW 01', wilayah: 'Taman Sari Hijau', waktu: '07.00 - 11.00' },
  { id: 'f2', hari: 'Senin', rwNumber: 'RW 01', wilayah: 'Taman Sari', waktu: '13.00 - 17.00' },
  { id: 'f3', hari: 'Selasa', rwNumber: 'RW 02', wilayah: 'Tiban Harmoni', waktu: '07.00 - 11.00' },
  { id: 'f4', hari: 'Selasa', rwNumber: 'RW 02', wilayah: 'Tiban Palem', waktu: '13.00 - 17.00' },
  { id: 'f5', hari: 'Rabu', rwNumber: 'RW 03', wilayah: 'Tiban Housing', waktu: '07.00 - 11.00' },
  { id: 'f6', hari: 'Rabu', rwNumber: 'RW 03', wilayah: 'New Tiban Housing', waktu: '13.00 - 17.00' },
  { id: 'f7', hari: 'Kamis', rwNumber: 'RW 04', wilayah: 'Villa Alam Lestari', waktu: '07.00 - 11.00' },
  { id: 'f8', hari: 'Kamis', rwNumber: 'RW 04', wilayah: 'Delta Villa', waktu: '13.00 - 17.00' },
  { id: 'f9', hari: 'Jumat', rwNumber: 'RW 05', wilayah: 'Mutiara View', waktu: '07.00 - 11.00' },
  { id: 'f10', hari: 'Jumat', rwNumber: 'RW 05', wilayah: 'Tiban Impian', waktu: '13.00 - 17.00' },
  { id: 'f11', hari: 'Sabtu', rwNumber: 'RW 06', wilayah: 'Glory Royal Residence', waktu: '07.00 - 11.00' },
  { id: 'f12', hari: 'Sabtu', rwNumber: 'RW 06', wilayah: 'Tiban Bukit Asri', waktu: '13.00 - 17.00' },
]

export default function Tentang() {
  const [selectedRw, setSelectedRw] = useState('')
  const [jadwalData, setJadwalData] = useState(FALLBACK_RW_SCHEDULES)
  const [rwOptions, setRwOptions] = useState([])

  useEffect(() => {
    const fetchSchedulesAndRw = async () => {
      try {
        const [rwRes, schedRes] = await Promise.all([
          supabase.from('rw_areas').select('id, rw_number, area_name').order('rw_number'),
          supabase
            .from('collection_schedules')
            .select('id, area, day, start_time, end_time, rw_areas (rw_number, area_name)')
            .eq('is_active', true)
            .order('area', { ascending: true }),
        ])

        if (rwRes.data && rwRes.data.length > 0) {
          setRwOptions(rwRes.data)
        }

        if (schedRes.data && schedRes.data.length > 0) {
          const dayOrder = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
          const formatted = schedRes.data
            .map((item) => {
              const rwNum =
                item.rw_areas?.rw_number ||
                (item.area?.match(/RW\s*\d+/i)?.[0]?.toUpperCase() ?? 'RW')
              const cleanWilayah = item.area
                ?.replace(/^RW\s*\d+\s*-\s*/i, '')
                .trim()
              const start = item.start_time?.slice(0, 5)?.replace(':', '.') || '07.00'
              const end = item.end_time?.slice(0, 5)?.replace(':', '.') || '11.00'
              return {
                id: item.id,
                hari: item.day,
                rwNumber: rwNum,
                wilayah: cleanWilayah || item.rw_areas?.area_name || item.area,
                waktu: `${start} - ${end}`,
              }
            })
            .sort((a, b) => {
              const dayDiff =
                (dayOrder.indexOf(a.hari) === -1 ? 99 : dayOrder.indexOf(a.hari)) -
                (dayOrder.indexOf(b.hari) === -1 ? 99 : dayOrder.indexOf(b.hari))
              if (dayDiff !== 0) return dayDiff
              return a.waktu.localeCompare(b.waktu)
            })
          setJadwalData(formatted)
        }
      } catch (err) {
        console.error('Error loading RW schedules:', err)
      }
    }

    fetchSchedulesAndRw()
  }, [])

  const dropdownRwList =
    rwOptions.length > 0
      ? rwOptions.map((rw) => ({
          value: rw.rw_number,
          label: `${rw.rw_number} - ${rw.area_name}`,
        }))
      : Array.from(new Set(jadwalData.map((j) => j.rwNumber))).map((rw) => ({
          value: rw,
          label: rw,
        }))

  const filteredJadwal = selectedRw
    ? jadwalData.filter((j) => j.rwNumber.toLowerCase() === selectedRw.toLowerCase())
    : jadwalData

  return (
    <div className="flex flex-col">
      {/* 1. HERO TENTANG KAMI (Sesuai Page 5 Top) */}
      <section className="bg-[#DDF2E5] border-b border-[#C7D8CF]/40">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 items-stretch min-h-[400px]">
            {/* Left Content */}
            <div className="py-12 sm:py-16 px-6 sm:px-8 lg:pr-10 lg:pl-4 flex flex-col justify-center">
              <div className="inline-flex items-center self-start px-4 py-1 rounded-full border border-[#064E46]/30 text-[#064E46] text-xs sm:text-[13px] font-semibold mb-6 tracking-wide">
                Bersama Jaga Lingkungan
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[41px] font-bold tracking-tight text-[#064E46] leading-[1.2] mb-5">
                Tentang Kami
              </h1>

              <p className="text-xs sm:text-sm text-[#064E46]/80 leading-relaxed max-w-lg mb-8 font-normal">
                Sampura adalah platform pelaporan sampah berbasis web yang hadir untuk memudahkan masyarakat dalam melaporkan masalah sampah di lingkungan sekitar. Kami percaya bahwa perubahan besar di mulai dari langkah kecil, dan setiap laporan Anda berarti untuk lingkungan yang lebih bersih dan sehat.
              </p>

              <div>
                <a
                  href="#jadwal-section"
                  className="inline-flex items-center justify-center px-6 py-2.5 rounded-full border border-[#064E46]/35 bg-[#BFE0CE]/40 hover:bg-[#BFE0CE]/70 text-[#064E46] font-medium text-sm transition-all"
                >
                  Pelajari Lebih Lanjut
                </a>
              </div>
            </div>

            {/* Right Image */}
            <div className="relative w-full min-h-[280px] lg:min-h-full overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=1000&q=80"
                alt="Petugas kebersihan Kota Batam"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3 PILAR: MISI, VISI, NILAI (Sesuai Page 5 Middle) */}
      <section className="bg-white py-12 px-4 sm:px-6 lg:px-8 border-b border-[#C7D8CF]/40">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#C7D8CF]/60">
          {/* Misi */}
          <div className="flex flex-col items-center text-center px-6 py-4 md:py-2">
            <div className="w-12 h-12 rounded-full bg-[#DDF2E5]/60 flex items-center justify-center text-[#064E46] mb-3">
              <Star className="w-6 h-6 stroke-[1.75]" />
            </div>
            <h3 className="text-base font-bold text-[#064E46] tracking-wide mb-1">Misi</h3>
            <p className="text-xs text-[#55766B] leading-relaxed font-normal">
              Mewujudkan lingkungan yang<br className="hidden sm:inline" /> bersih, sehat dan berkelanjutan
            </p>
          </div>

          {/* Visi */}
          <div className="flex flex-col items-center text-center px-6 py-4 md:py-2">
            <div className="w-12 h-12 rounded-full bg-[#DDF2E5]/60 flex items-center justify-center text-[#064E46] mb-3">
              <Eye className="w-6 h-6 stroke-[1.75]" />
            </div>
            <h3 className="text-base font-bold text-[#064E46] tracking-wide mb-1">Visi</h3>
            <p className="text-xs text-[#55766B] leading-relaxed font-normal">
              Menjadi platform pelaporan<br className="hidden sm:inline" /> sampah terdepan di Indonesia
            </p>
          </div>

          {/* Nilai */}
          <div className="flex flex-col items-center text-center px-6 py-4 md:py-2">
            <div className="w-12 h-12 rounded-full bg-[#DDF2E5]/60 flex items-center justify-center text-[#064E46] mb-3">
              <Heart className="w-6 h-6 stroke-[1.75]" />
            </div>
            <h3 className="text-base font-bold text-[#064E46] tracking-wide mb-1">Nilai</h3>
            <p className="text-xs text-[#55766B] leading-relaxed font-normal">
              Mudah, transparan dan<br className="hidden sm:inline" /> terkoordinasi
            </p>
          </div>
        </div>
      </section>

      {/* 3. JADWAL PENGANGKUTAN SAMPAH BERDASARKAN WILAYAH RW (Sesuai Page 5 Bottom) */}
      <section className="bg-[#DDF2E5]/60 py-16 px-4 sm:px-6 lg:px-8" id="jadwal-section">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center gap-2 text-[#064E46]">
            <Calendar className="w-5 h-5" />
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Jadwal Pengangkutan Sampah
            </h2>
          </div>

          {/* Filter Dropdown Wilayah RW */}
          <div className="max-w-md">
            <label className="block text-[11px] font-semibold text-[#064E46] mb-1">
              Pilih Wilayah RW
            </label>
            <select
              value={selectedRw}
              onChange={(e) => setSelectedRw(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#C7D8CF] text-xs text-gray-700 focus:outline-hidden focus:ring-2 focus:ring-[#064E46]"
            >
              <option value="">Semua Wilayah RW</option>
              {dropdownRwList.map((rw) => (
                <option key={rw.value} value={rw.value}>
                  {rw.label}
                </option>
              ))}
            </select>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-2xl border border-[#C7D8CF]/80 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#E7F6ED] border-b border-[#C7D8CF] text-[#064E46] font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-6 w-1/5">Hari</th>
                    <th className="py-3 px-6 w-1/5">Wilayah RW</th>
                    <th className="py-3 px-6 w-2/5">Area / Perumahan</th>
                    <th className="py-3 px-6 w-1/5">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C7D8CF]/40 text-gray-800 font-medium">
                  {filteredJadwal.map((item, idx) => (
                    <tr key={item.id || idx} className="hover:bg-[#F5F9F7] transition-colors">
                      <td className="py-3.5 px-6 font-bold text-[#064E46] whitespace-nowrap">
                        {item.hari}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DDF2E5] text-[#064E46]">
                          {item.rwNumber}
                        </span>
                      </td>
                      <td className="py-3.5 px-6">{item.wilayah}</td>
                      <td className="py-3.5 px-6 font-mono text-[#55766B] whitespace-nowrap">
                        {item.waktu}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
