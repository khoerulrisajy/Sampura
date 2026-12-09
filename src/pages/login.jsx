import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

export default function Login() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialMode =
    searchParams.get('mode') === 'reset' ||
    window.location.hash.includes('type=recovery')
      ? 'reset'
      : 'login'

  const [mode, setMode] = useState(initialMode) // 'login' | 'register' | 'forgot' | 'reset'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)
  const navigate = useNavigate()

  // Dengarkan event PASSWORD_RECOVERY saat pengguna membuka link reset password dari email
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setMode('reset')
        setErrorMsg(null)
        setSuccessMsg(null)
      }
    })

    return () => {
      subscription?.unsubscribe()
    }
  }, [])

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setErrorMsg(null)
    setSuccessMsg(null)
    setPassword('')
    setConfirmPassword('')
    if (nextMode !== 'reset' && searchParams.get('mode')) {
      setSearchParams({})
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) throw error

      // Ambil role akun dari profiles
      let { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .maybeSingle()

      // Pastikan profil tersedia jika belum dibuat oleh trigger
      if (!profile) {
        const fallbackName =
          data.user.user_metadata?.full_name ||
          data.user.email?.split('@')[0] ||
          'Admin Sampura'
        const { data: created } = await supabase
          .from('profiles')
          .upsert({
            id: data.user.id,
            full_name: fallbackName,
            role: 'admin_rw',
          })
          .select('role')
          .maybeSingle()
        profile = created
      }

      if (profile?.role === 'admin_rw') {
        navigate('/admin/laporan', { replace: true })
      } else if (profile?.role === 'petugas_kebersihan') {
        navigate('/petugas/dashboard', { replace: true })
      } else {
        setErrorMsg(
          'Akun Anda belum memiliki hak akses Admin RW. Hubungi pengelola sistem.'
        )
      }
    } catch (err) {
      console.error(err)
      setErrorMsg(
        err.message || 'Login gagal. Periksa kembali email dan kata sandi Anda.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const displayName =
        fullName.trim() || email.trim().split('@')[0] || 'Admin Sampura'
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: displayName },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      })

      if (error) throw error

      if (data.session && data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: displayName,
          role: 'admin_rw',
        })
        await supabase.auth.signOut()
      }

      setMode('login')
      setPassword('')
      setSuccessMsg(
        'Pendaftaran berhasil! Silakan masuk dengan akun Anda (konfirmasi email terlebih dahulu jika diminta).'
      )
    } catch (err) {
      console.error(err)
      setErrorMsg(err.message || 'Pendaftaran gagal.')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const cleanEmail = email.trim()
      if (!cleanEmail) {
        setErrorMsg('Silakan masukkan alamat email akun Anda.')
        setLoading(false)
        return
      }

      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/login?mode=reset`,
      })

      if (error) throw error

      setSuccessMsg(
        `Tautan reset password telah dikirim ke ${cleanEmail}. Silakan periksa kotak masuk atau folder Spam Anda, lalu klik tautan tersebut untuk membuat password baru.`
      )
    } catch (err) {
      console.error(err)
      setErrorMsg(
        err.message ||
          'Gagal mengirim tautan reset password. Pastikan email valid dan coba beberapa saat lagi.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    if (password.length < 6) {
      setErrorMsg('Password baru minimal harus 6 karakter.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok dengan password baru.')
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error

      // Keluar dari sesi recovery agar pengguna login secara manual lewat form Masuk
      await supabase.auth.signOut()
      setSearchParams({})
      setMode('login')
      setPassword('')
      setConfirmPassword('')
      setSuccessMsg(
        'Password berhasil diperbarui! Silakan masuk menggunakan password baru Anda.'
      )
    } catch (err) {
      console.error(err)
      setErrorMsg(
        err.message ||
          'Gagal memperbarui password. Pastikan Anda membuka halaman ini dari tautan reset di email yang masih aktif.'
      )
    } finally {
      setLoading(false)
    }
  }

  const headingByMode = {
    login: {
      title: 'Selamat Datang Kembali',
      subtitle: 'Masuk untuk melanjutkan ke akun anda.',
    },
    register: {
      title: 'Daftar Akun Pengelola',
      subtitle: 'Lengkapi data untuk mendaftarkan akun pengelola baru.',
    },
    forgot: {
      title: 'Lupa Password?',
      subtitle:
        'Masukkan email akun Admin Anda untuk menerima tautan reset password.',
    },
    reset: {
      title: 'Buat Password Baru',
      subtitle: 'Masukkan kata sandi baru untuk akun pengelola Sampura Anda.',
    },
  }[mode]

  const activeSubmitHandler = {
    login: handleLogin,
    register: handleRegister,
    forgot: handleForgotPassword,
    reset: handleResetPassword,
  }[mode]

  return (
    <div className="bg-[#DDF2E5]/50 min-h-[calc(100vh-80px)] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto bg-white rounded-3xl border border-[#C7D8CF]/70 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Side: Brand Illustration (Sesuai Page 7) */}
        <div className="md:col-span-5 bg-gradient-to-b from-[#E7F6ED] to-[#DDF2E5] p-8 flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[260px] md:min-h-[460px]">
          <div className="w-48 h-48 rounded-full bg-[#BFE0CE]/30 absolute -bottom-10 -left-10 blur-xl pointer-events-none"></div>
          <div className="w-48 h-48 rounded-full bg-[#BFE0CE]/30 absolute -top-10 -right-10 blur-xl pointer-events-none"></div>

          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-center mb-1">
              <img
                src="/truck-icon.png"
                alt="Sampura Truck"
                className="w-24 h-auto drop-shadow-xs"
              />
            </div>

            <span className="text-3xl font-extrabold tracking-tight text-[#064E46] block">
              sampura<span className="text-[#176B50]">.</span>
            </span>

            <p className="text-xs text-[#064E46]/80 font-medium tracking-wide">
              Lapor • Pantau • Jaga
            </p>
          </div>
        </div>

        {/* Right Side: Form (Sesuai Page 7) */}
        <div className="md:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
          {(mode === 'forgot' || mode === 'reset') && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064E46] hover:underline mb-4 self-start cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Halaman Masuk</span>
            </button>
          )}

          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#064E46] tracking-tight">
              {headingByMode.title}
            </h1>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              {headingByMode.subtitle}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={activeSubmitHandler} className="space-y-4">
            {/* Nama Lengkap (khusus Register) */}
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#064E46] mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full border border-gray-300 text-xs focus:outline-hidden focus:ring-2 focus:ring-[#064E46]"
                />
              </div>
            )}

            {/* Email Input (login, register, forgot) */}
            {mode !== 'reset' && (
              <div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="Email akun pengelola"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-2.5 rounded-full border border-gray-300 text-xs focus:outline-hidden focus:ring-2 focus:ring-[#064E46]"
                  />
                </div>
              </div>
            )}

            {/* Password Input (login, register, reset) */}
            {mode !== 'forgot' && (
              <div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'reset' || mode === 'register' ? 6 : undefined}
                    placeholder={
                      mode === 'reset' ? 'Password baru (min. 6 karakter)' : 'Password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-11 py-2.5 rounded-full border border-gray-300 text-xs focus:outline-hidden focus:ring-2 focus:ring-[#064E46]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Konfirmasi Password Baru (khusus reset) */}
            {mode === 'reset' && (
              <div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Ulangi password baru"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-11 pr-11 py-2.5 rounded-full border border-gray-300 text-xs focus:outline-hidden focus:ring-2 focus:ring-[#064E46]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Remember Me & Forgot Password (khusus login) */}
            {mode === 'login' && (
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 text-gray-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 text-[#064E46] rounded border-gray-300 focus:ring-[#064E46]"
                  />
                  <span>Ingatkan saya</span>
                </label>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-gray-500 hover:text-[#064E46] font-medium text-xs cursor-pointer"
                >
                  Lupa Password?
                </button>
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#064E46] hover:bg-[#0B594E] disabled:opacity-60 text-white py-3 rounded-full font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                ) : mode === 'register' ? (
                  'Daftar'
                ) : mode === 'forgot' ? (
                  'Kirim Tautan Reset Password'
                ) : mode === 'reset' ? (
                  'Simpan Password Baru'
                ) : (
                  'Masuk'
                )}
              </button>
            </div>

            {/* Divider 'atau' & Toggle Login/Register */}
            {(mode === 'login' || mode === 'register') && (
              <>
                <div className="relative py-1 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200"></div>
                  </div>
                  <span className="relative bg-white px-3 text-[11px] text-gray-400">
                    atau
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    switchMode(mode === 'register' ? 'login' : 'register')
                  }
                  className="w-full border border-[#064E46] text-[#064E46] hover:bg-[#DDF2E5]/50 py-2.5 rounded-full font-bold text-xs transition-colors cursor-pointer"
                >
                  {mode === 'register'
                    ? 'Sudah Punya Akun? Masuk'
                    : 'Daftar Akun'}
                </button>
              </>
            )}
          </form>
        </div>
      </div>

      <p className="text-[11px] text-[#55766B] text-center mt-6">
        © 2025 Sampura Batam. Platform Pelaporan & Pengelolaan Sampah Digital.
      </p>
    </div>
  )
}
