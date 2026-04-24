'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'

export default function SignupPage() {
  const router = useRouter()
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [school, setSchool] = useState('NONE')
  const [role, setRole] = useState('student')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    // 1. Sign up user in Supabase Auth
    const { data, error: signupError } = await supabase.auth.signUp({
      email,
      password,
    })

    if (signupError) {
      setError(signupError.message)
      setLoading(false)
      return
    }

    if (data.user) {
      // 2. Create profile row
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: data.user.id,
          email: email,
          school: role === 'student' ? school : null,
          role: role
        })

      if (profileError) {
        setError(profileError.message)
        setLoading(false)
        return
      }

      if (role === 'recommender') {
        router.push('/recommender')
      } else {
        router.push('/dashboard')
      }
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] bg-white p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 space-y-6 border border-gray-100">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-[#00314a]">Create Account</h1>
          <p className="text-gray-500 mt-2">Join the GW Early Selection Program</p>
        </div>

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input 
              type="email" 
              required
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gwu-blue focus:border-transparent outline-none transition-all font-medium bg-white text-gray-800" 
              placeholder="email@gwu.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input 
              type="password" 
              required
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gwu-blue focus:border-transparent outline-none transition-all font-medium bg-white text-gray-800" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-gray-400 mb-2">I am a...</label>
              <select 
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gwu-blue focus:border-transparent outline-none transition-all text-gray-900 font-bold text-xs"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="student">Student</option>
                <option value="recommender">Recommender</option>
              </select>
            </div>
            {role === 'student' && (
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-gray-400 mb-2">School</label>
                <select 
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gwu-blue focus:border-transparent outline-none transition-all text-gray-900 bg-white font-bold text-xs"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                >
                  <option value="NONE" className="text-gray-900">Select School</option>
                  <option value="SEAS" className="text-gray-900">SEAS</option>
                  <option value="CCAS" className="text-gray-900">CCAS</option>
                  <option value="GWSPH" className="text-gray-900">GWSPH</option>
                </select>
              </div>
            )}
          </div>

          {error && (
            <p className="text-red-500 text-sm bg-red-50 p-2 rounded border border-red-200">
              {error}
            </p>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-gwu-blue text-white px-6 py-2 rounded-lg font-semibold hover:bg-opacity-90 transition-all active:scale-95 py-3 flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              'Sign Up'
            )}
          </button>
        </form>

        <div className="text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link href="/login" className="text-gwu-blue font-semibold hover:underline">Log In</Link>
        </div>
      </div>
    </div>
  )
}
