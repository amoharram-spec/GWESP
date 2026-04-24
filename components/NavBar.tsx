'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'

export default function NavBar() {
  const router = useRouter()
  const supabase = createClient()
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        setProfile(profile)
      }
    }
    getUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
        if (session?.user) {
          supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single()
            .then(({ data }) => setProfile(data))
        } else {
          setProfile(null)
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.refresh()
    router.push('/login')
  }

  return (
    <header className="w-full">
      {/* Primary Header */}
      <div className="bg-[#00314a] text-white py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-[0.2em] uppercase leading-tight">The George</span>
            <span className="text-xl font-black uppercase leading-tight">Washington</span>
            <span className="text-xl font-black uppercase leading-tight">University</span>
            <span className="text-[10px] font-bold tracking-[0.3em] uppercase mt-1 opacity-80">Washington, DC</span>
          </div>
          
          <div className="flex items-center gap-6">
            {!user ? (
              <Link 
                href="/signup" 
                className="bg-[#0073c1] hover:bg-[#005fa0] text-white px-8 py-2.5 rounded font-bold text-sm transition-colors uppercase tracking-wider"
              >
                Apply
              </Link>
            ) : (
              <div className="flex items-center gap-4">
                <span className="text-xs opacity-70 hidden md:inline">{user.email}</span>
                <button 
                  onClick={handleSignOut}
                  className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded text-xs font-bold uppercase tracking-widest transition-all"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Secondary Nav */}
      <div className="bg-[#00263a] text-white text-[11px] font-bold uppercase tracking-[0.15em]">
        <div className="max-w-7xl mx-auto flex justify-center py-3.5 gap-8 px-4">
          <Link href="/" className="hover:text-gwu-buff transition-colors">Home</Link>
          <div className="w-px h-3 bg-white/20 self-center" />
          <Link href="/dashboard" className="hover:text-gwu-buff transition-colors">Dashboard</Link>
          <div className="w-px h-3 bg-white/20 self-center" />
          <Link href="/apply" className="hover:text-gwu-buff transition-colors">Apply</Link>
          <div className="w-px h-3 bg-white/20 self-center" />
          <a 
            href="https://smhs.gwu.edu/academics/md-program/admissions/joint-programs/early-selection" 
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-gwu-buff transition-colors"
          >
            Program Details
          </a>
          <div className="w-px h-3 bg-white/20 self-center" />
          {profile?.role === 'admin' && (
            <Link href="/admin" className="text-gwu-buff hover:text-white transition-colors">Admin Console</Link>
          )}
        </div>
      </div>

      {/* Breadcrumbs */}
      <div className="bg-white border-b border-gray-100 py-2">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
          <Link href="/" className="text-gwu-blue hover:underline">Home</Link>
          <span>›</span>
          <span className="text-gray-600">GW Med Early Selection Program</span>
        </div>
      </div>
    </header>
  )
}
