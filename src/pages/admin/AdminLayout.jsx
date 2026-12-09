import React, { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useOutletContext } from 'react-router-dom'
import {
  Mail,
  Settings,
  Bell,
  LogOut,
  ArrowLeft,
  LayoutDashboard,
  Calendar,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import SampuraLogo from '../../components/SampuraLogo'

export default function AdminLayout() {
  const { profile } = useOutletContext() || {}
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const fetchPending = async () => {
      try {
        const { count, error } = await supabase
          .from('reports')
          .select('*', { count: 'exact', head: true })
          .in('status', ['Menunggu', 'Menunggu Verifikasi'])

        if (!error && count !== null) {
          setUnreadCount(count)
        }
      } catch (err) {
        console.error(err)
      }
    }
    fetchPending()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex bg-[#F5F9F7]">
      {/* 1. DARK GREEN SIDEBAR (Sesuai Page 8 & 9) */}
      <aside className="w-64 bg-[#064E46] text-white flex flex-col justify-between p-6 shrink-0 hidden md:flex">
        <div className="space-y-8">
          {/* Logo Brand */}
          <SampuraLogo variant="white" size="sm" />

          {/* Sidebar Nav Items */}
          <nav className="space-y-1.5 text-xs font-semibold">
            <NavLink
              to="/admin/dashboard"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white font-bold'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Ringkasan</span>
            </NavLink>

            <NavLink
              to="/admin/laporan"
              className={({ isActive }) =>
                `flex items-center justify-between px-4 py-3 rounded-xl transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white font-bold'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4" />
                <span>Laporan Masuk</span>
              </div>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-stone-900">
                  {unreadCount}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/admin/jadwal"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white font-bold'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Calendar className="w-4 h-4" />
              <span>Jadwal Pengangkutan</span>
            </NavLink>

            <NavLink
              to="/admin/pengaturan"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white font-bold'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Settings className="w-4 h-4" />
              <span>Pengaturan</span>
            </NavLink>
          </nav>
        </div>

        {/* Sidebar Footer (Sesuai Page 9: v1.0.0 • Batam) */}
        <div className="space-y-3 pt-6 border-t border-white/10 text-[11px] text-white/50">
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Akun</span>
          </button>
          <div className="flex items-center justify-between">
            <span>© 2026 Sampura Batam</span>
            <span className="text-[10px] text-emerald-300/80 font-mono">v1.0.0 • Batam</span>
          </div>
        </div>
      </aside>

      {/* 2. MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Header */}
        <header className="h-20 bg-white border-b border-[#C7D8CF]/60 px-6 sm:px-10 flex items-center justify-between">
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center gap-2.5 text-[#064E46] hover:text-[#0B594E] transition-colors group"
            title="Buka Ringkasan Admin RW"
          >
            <ArrowLeft className="w-5 h-5 text-gray-400 group-hover:text-[#064E46] transition-colors" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Portal Admin RW
            </span>
          </Link>

          {/* Right: Bell & Profile Avatar (Sesuai Page 9) */}
          <div className="flex items-center gap-4">
            <button className="text-gray-400 hover:text-[#064E46] p-1.5 rounded-full hover:bg-gray-50 transition-colors">
              <Bell className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#064E46] text-white font-bold flex items-center justify-center text-xs overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
                  alt="Admin Avatar"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-xs font-bold text-gray-800">
                {profile?.full_name || 'Admin'}
              </span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-10 pb-24 md:pb-10">
          <Outlet context={{ profile }} />
        </main>
      </div>

      {/* 3. MOBILE BOTTOM NAVIGATION BAR (Khusus Smartphone / Layar < md) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#C7D8CF] px-2 py-2 flex items-center justify-around z-50 shadow-lg">
        <NavLink
          to="/admin/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold transition-colors ${
              isActive
                ? 'text-[#064E46] bg-[#DDF2E5]'
                : 'text-gray-500 hover:text-[#064E46]'
            }`
          }
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Ringkasan</span>
        </NavLink>

        <NavLink
          to="/admin/laporan"
          className={({ isActive }) =>
            `relative flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold transition-colors ${
              isActive
                ? 'text-[#064E46] bg-[#DDF2E5]'
                : 'text-gray-500 hover:text-[#064E46]'
            }`
          }
        >
          <div className="relative">
            <Mail className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-2 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </div>
          <span>Laporan</span>
        </NavLink>

        <NavLink
          to="/admin/jadwal"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold transition-colors ${
              isActive
                ? 'text-[#064E46] bg-[#DDF2E5]'
                : 'text-gray-500 hover:text-[#064E46]'
            }`
          }
        >
          <Calendar className="w-5 h-5" />
          <span>Jadwal</span>
        </NavLink>

        <NavLink
          to="/admin/pengaturan"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] font-bold transition-colors ${
              isActive
                ? 'text-[#064E46] bg-[#DDF2E5]'
                : 'text-gray-500 hover:text-[#064E46]'
            }`
          }
        >
          <Settings className="w-5 h-5" />
          <span>Pengaturan</span>
        </NavLink>
      </nav>
    </div>
  )
}
