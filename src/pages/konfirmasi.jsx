import React, { useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { Check, Copy, Search } from 'lucide-react'

export default function Konfirmasi() {
  const location = useLocation()
  const stateData = location.state || {}
  const reportNumber = stateData.reportNumber || 'LPR-20261201-0001'
  const accessCode = stateData.accessCode || null
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportNumber)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="bg-[#DDF2E5]/50 min-h-[calc(100vh-80px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#C7D8CF]/70 shadow-sm p-8 sm:p-10 text-center space-y-6 animate-in zoom-in-95 duration-200">
        {/* Green Checkmark Circle */}
        <div className="w-16 h-16 rounded-full bg-[#064E46] text-white flex items-center justify-center mx-auto shadow-md">
          <Check className="w-8 h-8 stroke-[3]" />
        </div>

        {/* Title & Subtitle */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#064E46] tracking-tight">
            Terima Kasih!
          </h1>
          <p className="text-xs text-[#064E46]/80 leading-relaxed font-medium">
            Laporan Anda telah berhasil dikirim.<br />
            Simpan nomor laporan Anda berikut ini:
          </p>
        </div>

        {/* Report Number Pill Badge + Copy */}
        <div className="flex flex-col items-center gap-2.5">
          <span className="inline-block px-6 py-2 bg-[#6FB493] text-white font-bold text-sm sm:text-base rounded-full shadow-xs tracking-wide font-mono">
            {reportNumber}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#064E46] hover:text-[#0B594E] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copied ? 'Nomor laporan tersalin!' : 'Salin Nomor Laporan'}</span>
          </button>

          {accessCode && (
            <div className="mt-1 px-4 py-2 rounded-2xl bg-[#F5F9F7] border border-[#C7D8CF]/80 text-[11px] text-[#55766B]">
              Kode Akses Rahasia:{' '}
              <span className="font-mono font-bold text-[#064E46] tracking-widest">
                {accessCode}
              </span>
            </div>
          )}
        </div>

        {/* Info Text */}
        <p className="text-xs text-[#55766B] leading-relaxed max-w-xs mx-auto">
          Gunakan nomor laporan di atas untuk memantau perkembangan penanganan melalui halaman{' '}
          <Link
            to={`/cek-status?nomor=${encodeURIComponent(reportNumber)}`}
            className="font-bold text-[#064E46] hover:underline"
          >
            Cek Status
          </Link>
          .
        </p>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            to={`/cek-status?nomor=${encodeURIComponent(reportNumber)}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#064E46] hover:bg-[#0B594E] text-white font-bold text-xs shadow-md transition-all"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Cek Status Laporan</span>
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-full border border-[#C7D8CF] bg-white hover:bg-[#F5F9F7] text-[#064E46] font-bold text-xs transition-all"
          >
            Kembali Ke Beranda
          </Link>
        </div>
      </div>
    </div>
  )
}
