import React, { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

export default function ProtectedRoute({ allowedRoles = ['admin_rw'] }) {
  const [loading, setLoading] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [profile, setProfile] = useState(null)
  const allowedRolesKey = allowedRoles.join(',')

  useEffect(() => {
    let active = true

    const checkAuth = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session) {
          if (active) {
            setAuthorized(false)
            setLoading(false)
          }
          return
        }

        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .maybeSingle()

        let resolvedProfile = data

        if ((!resolvedProfile || error) && session.user) {
          const fallbackName =
            session.user.user_metadata?.full_name ||
            session.user.email?.split('@')[0] ||
            'Admin Sampura'

          const { data: createdProfile } = await supabase
            .from('profiles')
            .upsert({
              id: session.user.id,
              full_name: fallbackName,
              role: 'admin_rw',
            })
            .select('*')
            .maybeSingle()

          resolvedProfile = createdProfile
        }

        const rolesList = allowedRolesKey.split(',').filter(Boolean)

        if (!active) return

        if (resolvedProfile && rolesList.includes(resolvedProfile.role)) {
          setProfile(resolvedProfile)
          setAuthorized(true)
        } else {
          setAuthorized(false)
        }
      } catch (err) {
        console.error('Auth verification error:', err)
        if (active) setAuthorized(false)
      } finally {
        if (active) setLoading(false)
      }
    }

    checkAuth()

    return () => {
      active = false
    }
  }, [allowedRolesKey])

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#064E46] mb-3" />
        <p className="text-sm">Memverifikasi hak akses pengelola...</p>
      </div>
    )
  }

  if (!authorized) {
    return <Navigate to="/login" replace />
  }

  return <Outlet context={{ profile }} />
}
