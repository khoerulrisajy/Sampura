import React from 'react'
import {
  Clock,
  ShieldCheck,
  Send,
  PlayCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import { normalizeStatus } from '../lib/statusUtils'

export default function StatusBadge({ status, size = 'md' }) {
  const normalized = normalizeStatus(status)

  const getStatusConfig = (st) => {
    switch (st) {
      case 'Menunggu':
        return {
          bg: 'bg-amber-100 text-amber-800 border-amber-300',
          icon: Clock,
          label: 'Menunggu',
        }
      case 'Diverifikasi':
        return {
          bg: 'bg-teal-100 text-teal-800 border-teal-300',
          icon: ShieldCheck,
          label: 'Diverifikasi',
        }
      case 'Diteruskan':
        return {
          bg: 'bg-blue-100 text-blue-800 border-blue-300',
          icon: Send,
          label: 'Diteruskan',
        }
      case 'Dalam Penanganan':
        return {
          bg: 'bg-purple-100 text-purple-800 border-purple-300',
          icon: PlayCircle,
          label: 'Dalam Penanganan',
        }
      case 'Selesai':
        return {
          bg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          icon: CheckCircle2,
          label: 'Selesai',
        }
      case 'Ditolak':
        return {
          bg: 'bg-red-100 text-red-800 border-red-300',
          icon: XCircle,
          label: 'Ditolak',
        }
      default:
        return {
          bg: 'bg-gray-100 text-gray-800 border-gray-300',
          icon: Clock,
          label: st || 'Menunggu',
        }
    }
  }

  const config = getStatusConfig(normalized)
  const Icon = config.icon

  const sizeClasses =
    {
      sm: 'text-xs px-2.5 py-0.5 gap-1.5',
      md: 'text-xs sm:text-sm px-3 py-1 gap-1.5',
      lg: 'text-sm sm:text-base px-4 py-1.5 gap-2 font-semibold',
    }[size] || 'text-xs sm:text-sm px-3 py-1 gap-1.5'

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border shadow-2xs whitespace-nowrap ${config.bg} ${sizeClasses}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{config.label}</span>
    </span>
  )
}
