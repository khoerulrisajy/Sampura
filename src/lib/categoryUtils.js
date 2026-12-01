export const REPORT_CATEGORIES = [
  {
    name: 'Sampah Menumpuk',
    aliases: ['Sampah Menumpuk'],
  },
  {
    name: 'Pengangkutan Bermasalah',
    aliases: ['Pengangkutan Bermasalah', 'Keterlambatan Pengangkutan'],
  },
  {
    name: 'Pembuangan Sampah Sembarangan',
    aliases: ['Pembuangan Sampah Sembarangan', 'Pembuangan Sampah Liar'],
  },
  {
    name: 'Gangguan Akibat Sampah',
    aliases: ['Gangguan Akibat Sampah', 'Bau & Gangguan Lingkungan', 'Sampah Menyumbat Saluran Air'],
  },
]

/**
 * Menyaring dan mengurutkan kategori dari Supabase agar selalu menampilkan
 * tepat 4 kategori utama sesuai urutan yang ditentukan sambil mempertahankan UUID asli Supabase.
 */
export function mapSupabaseCategories(dbCategories = []) {
  return REPORT_CATEGORIES.map((target) => {
    const matched = dbCategories.find(
      (item) => item.name === target.name || target.aliases.includes(item.name)
    )
    if (!matched) return null
    return {
      ...matched,
      name: target.name,
    }
  }).filter(Boolean)
}

/**
 * Menormalkan nama kategori pada tampilan dashboard admin dan detail laporan
 * agar laporan lama maupun baru tetap tampil konsisten dengan 4 kategori utama.
 */
export function formatCategoryName(categoryName) {
  if (!categoryName) return '-'
  const found = REPORT_CATEGORIES.find(
    (item) => item.name === categoryName || item.aliases.includes(categoryName)
  )
  return found ? found.name : categoryName
}
