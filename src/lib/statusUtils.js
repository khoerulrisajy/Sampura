export const REPORT_STATUSES = [
  'Menunggu',
  'Diverifikasi',
  'Diteruskan',
  'Dalam Penanganan',
  'Selesai',
  'Ditolak',
]

export const STATUS_PROGRESS_FLOW = [
  'Menunggu',
  'Diverifikasi',
  'Diteruskan',
  'Dalam Penanganan',
  'Selesai',
]

export const ALLOWED_TRANSITIONS = {
  Menunggu: ['Diverifikasi', 'Ditolak'],
  Diverifikasi: ['Diteruskan', 'Ditolak'],
  Diteruskan: ['Dalam Penanganan'],
  'Dalam Penanganan': ['Selesai'],
  Selesai: [],
  Ditolak: [],
}

export const STATUS_DESCRIPTIONS = {
  Menunggu: 'Laporan baru masuk dan belum diperiksa oleh Admin RW.',
  Diverifikasi: 'Admin RW sudah memeriksa dan menyatakan laporan valid.',
  Diteruskan: 'Laporan valid sudah diteruskan kepada petugas atau pemerintah terkait.',
  'Dalam Penanganan': 'Petugas atau pemerintah terkait sedang menindaklanjuti laporan.',
  Selesai: 'Permasalahan sampah sudah ditangani.',
  Ditolak: 'Laporan tidak valid atau tidak dapat ditindaklanjuti.',
}

export const DEFAULT_PUBLIC_NOTES = {
  Menunggu: 'Laporan berhasil diterima oleh sistem dan menunggu pemeriksaan Admin RW.',
  Diverifikasi: 'Laporan telah diperiksa dan dinyatakan valid oleh Admin RW.',
  Diteruskan: 'Laporan valid telah diteruskan kepada petugas atau instansi pemerintah terkait.',
  'Dalam Penanganan': 'Petugas atau pemerintah terkait sedang menindaklanjuti laporan di lapangan.',
  Selesai: 'Permasalahan sampah telah selesai ditangani.',
  Ditolak: 'Laporan ditolak oleh Admin RW.',
}

export function normalizeStatus(status) {
  if (!status) return 'Menunggu'
  if (status === 'Menunggu Verifikasi') return 'Menunggu'
  if (status === 'Diteruskan ke Pemerintah') return 'Diteruskan'
  return status
}

export function getNextAllowedStatuses(currentStatus) {
  const normalized = normalizeStatus(currentStatus)
  return ALLOWED_TRANSITIONS[normalized] || []
}

export function getStatusSelectClasses(status) {
  const normalized = normalizeStatus(status)
  switch (normalized) {
    case 'Menunggu':
      return 'bg-amber-50 text-amber-800 border-amber-200'
    case 'Diverifikasi':
      return 'bg-teal-50 text-teal-800 border-teal-200'
    case 'Diteruskan':
      return 'bg-blue-50 text-blue-800 border-blue-200'
    case 'Dalam Penanganan':
      return 'bg-purple-50 text-purple-800 border-purple-200'
    case 'Selesai':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200'
    case 'Ditolak':
      return 'bg-red-50 text-red-700 border-red-200'
    default:
      return 'bg-gray-50 text-gray-700 border-gray-200'
  }
}
