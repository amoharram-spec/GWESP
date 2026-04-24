'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function Dashboard() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [submission, setSubmission] = useState<any>(null)
  const [recommenders, setRecommenders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // Recommender Form State
  const [recName, setRecName] = useState('')
  const [recEmail, setRecEmail] = useState('')
  const [recRel, setRecRel] = useState('')
  const [addingRec, setAddingRec] = useState(false)

  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    async function getData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUser(user)

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      
      if (profile?.role === 'recommender') {
        router.push('/recommender')
        return
      }
      if (profile?.role === 'admin') {
        router.push('/admin')
        return
      }
      
      setProfile(profile)

      const { data: sub } = await supabase
        .from('submissions')
        .select('*')
        .eq('profile_id', user.id)
        .single()
      setSubmission(sub)

      const { data: recs } = await supabase
        .from('recommendations')
        .select('*')
        .eq('profile_id', user.id)
      setRecommenders(recs || [])

      setLoading(true) // Should be false but I'll set it here to be safe and then false at end
      setLoading(false)
    }
    getData()
  }, [])

  const handleAddRecommender = async (e: React.FormEvent) => {
    e.preventDefault()
    if (recommenders.length >= 3) return
    
    setAddingRec(true)
    const { data, error } = await supabase
      .from('recommendations')
      .insert([
        { 
          profile_id: user.id,
          name: recName,
          email: recEmail,
          relationship: recRel
        }
      ])
      .select()

    if (!error) {
      // Trigger the Resend Email API
      try {
        await fetch('/api/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recommenderEmail: recEmail,
            recommenderName: recName,
            studentName: submission?.applicant_name || user.email.split('@')[0]
          })
        })
      } catch (err) {
        console.error('Failed to send email notification:', err)
      }

      setRecommenders([...recommenders, data[0]])
      setRecName('')
      setRecEmail('')
      setRecRel('')
    }
    setAddingRec(false)
  }

  const handleDeleteRec = async (id: string) => {
    const { error } = await supabase
      .from('recommendations')
      .delete()
      .eq('id', id)
    
    if (!error) {
      setRecommenders(recommenders.filter(r => r.id !== id))
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-gwu-blue border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-16">
      <div className="space-y-12">
        <div className="border-b border-gray-100 pb-8">
          <h1 className="text-5xl font-black text-[#00314a] tracking-tighter uppercase">Student Dashboard</h1>
          <p className="text-lg text-gwu-buff font-bold mt-2 uppercase tracking-widest">{profile?.school} PORTAL</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Status Card */}
          <div className="bg-white p-8 rounded-xl border-t-4 border-t-gwu-buff border border-gray-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Application Status</h3>
              <p className={`text-3xl font-extrabold mt-4 ${submission?.status === 'Submitted' ? 'text-green-600' : submission?.status === 'Draft' ? 'text-amber-600' : 'text-gwu-blue'}`}>
                {submission?.status === 'Submitted' ? 'Submitted' : submission?.status === 'Draft' ? 'Draft' : 'Not Started'}
              </p>
            </div>
            {submission?.status === 'Submitted' ? (
              <p className="text-sm text-gray-500 mt-6 font-medium italic">Submitted on {new Date(submission.submitted_at).toLocaleDateString()}</p>
            ) : (
              <Link href="/apply" className="mt-8 bg-gwu-blue text-white px-6 py-3 rounded-lg font-bold hover:bg-opacity-90 transition-all text-center border-b-2 border-b-black/20">
                {submission?.status === 'Draft' ? 'Continue Draft' : 'Start Application'}
              </Link>
            )}
          </div>

          {/* Profile Card */}
          <div className="bg-white p-8 rounded-xl border-t-4 border-t-gwu-gold border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Profile Details</h3>
            <div className="mt-6 space-y-4">
              <div className="flex justify-between border-b border-gray-50 pb-2">
                <span className="text-gray-500 font-medium text-sm">School:</span>
                <span className="font-bold text-gwu-blue">{profile?.school}</span>
              </div>
              <div className="flex justify-between border-b border-gray-50 pb-2">
                <span className="text-gray-500 font-medium text-sm">Role:</span>
                <span className="font-bold text-gwu-blue capitalize">{profile?.role}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium text-sm">Email:</span>
                <span className="font-bold text-gwu-blue text-xs">{user?.email}</span>
              </div>
            </div>
          </div>

          {/* Recommenders Card */}
          <div className="bg-white p-8 rounded-xl border-t-4 border-t-gwu-blue border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Letters of Recommendation</h3>
            
            <div className="mt-6 space-y-3">
              {recommenders.map(rec => (
                <div key={rec.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg group border border-gray-100">
                  <div>
                    <p className="font-bold text-sm text-gwu-blue leading-tight">{rec.name}</p>
                    <p className="text-[10px] text-gray-500 font-medium">{rec.relationship}</p>
                  </div>
                  <button onClick={() => handleDeleteRec(rec.id)} className="opacity-0 group-hover:opacity-100 text-red-500 text-[10px] font-bold uppercase">Remove</button>
                </div>
              ))}

              {recommenders.length < 3 && (
                <form onSubmit={handleAddRecommender} className="mt-4 space-y-2 border-t border-gray-100 pt-4">
                  <input required className="w-full text-xs px-3 py-2 rounded border border-gray-200 outline-none focus:ring-1 focus:ring-gwu-blue" placeholder="Name" value={recName} onChange={e => setRecName(e.target.value)} />
                  <input required type="email" className="w-full text-xs px-3 py-2 rounded border border-gray-200 outline-none focus:ring-1 focus:ring-gwu-blue" placeholder="Email" value={recEmail} onChange={e => setRecEmail(e.target.value)} />
                  <select required className="w-full text-xs px-3 py-2 rounded border border-gray-200 outline-none focus:ring-1 focus:ring-gwu-blue font-bold text-gray-900 bg-white" value={recRel} onChange={e => setRecRel(e.target.value)}>
                    <option value="" className="text-gray-900">Select Relationship</option>
                    <option value="Science Professor" className="text-gray-900">Science Professor (Required)</option>
                    <option value="Non-Science Professor" className="text-gray-900">Non-Science Professor</option>
                    <option value="Clinical Supervisor" className="text-gray-900">Clinical Supervisor</option>
                    <option value="Other" className="text-gray-900">Other</option>
                  </select>
                  <button type="submit" disabled={addingRec} className="w-full bg-gwu-blue text-white py-2 rounded text-xs font-black uppercase tracking-widest">
                    {addingRec ? 'Adding...' : 'Add Recommender'}
                  </button>
                </form>
              )}
              {recommenders.length >= 3 && (
                <p className="text-[10px] text-center text-green-600 font-bold uppercase mt-4">✓ 3 Recommenders Registered</p>
              )}
            </div>
          </div>
        </div>

        {profile?.role === 'admin' && (
          <div className="bg-[#00314a] p-10 rounded-2xl text-white flex flex-col md:flex-row items-center justify-between gap-8 border-b-8 border-b-gwu-gold shadow-2xl">
            <div>
              <h2 className="text-3xl font-black tracking-tight uppercase">Admin Console</h2>
              <p className="opacity-70 mt-2 font-medium">Manage questions, view all applicants, and track recommendation statuses.</p>
            </div>
            <Link href="/admin" className="bg-white text-[#00314a] px-10 py-4 rounded-lg font-black uppercase tracking-widest hover:bg-gwu-gold hover:text-white transition-all shadow-xl">
              Open Admin Console
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
