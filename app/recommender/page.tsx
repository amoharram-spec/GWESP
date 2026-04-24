'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'

export default function RecommenderPortal() {
  const [user, setUser] = useState<any>(null)
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedRequest, setSelectedRequest] = useState<any>(null)
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)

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

      // Fetch requests matching this user's email
      const { data: recs } = await supabase
        .from('recommendations')
        .select(`
          *,
          profiles:profile_id (
            email,
            school
          )
        `)
        .eq('email', user.email)
      
      setRequests(recs || [])
      setLoading(false)
    }
    getData()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRequest) return

    setSubmitting(true)
    const { error } = await supabase
      .from('recommendations')
      .update({
        content: content,
        status: 'Submitted'
      })
      .eq('id', selectedRequest.id)

    if (!error) {
      setRequests(requests.map(r => 
        r.id === selectedRequest.id ? { ...r, status: 'Submitted', content: content } : r
      ))
      setSelectedRequest(null)
      setContent('')
      alert('Recommendation submitted successfully. Thank you!')
    }
    setSubmitting(false)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-[#00314a] border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-16">
      <div className="space-y-12">
        <div className="border-b border-gray-100 pb-8">
          <h1 className="text-5xl font-black text-[#00314a] tracking-tighter uppercase">Recommender Portal</h1>
          <p className="text-gwu-buff font-bold mt-2 uppercase tracking-widest text-sm">Review & Submit Student Recommendations</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Requests List */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-6">Pending Requests</h2>
            {requests.length === 0 && (
              <div className="p-8 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-center">
                <p className="text-sm text-gray-500 italic">No recommendation requests found for {user.email}.</p>
              </div>
            )}
            {requests.map(req => (
              <button
                key={req.id}
                onClick={() => setSelectedRequest(req)}
                className={`w-full text-left p-6 rounded-xl border transition-all shadow-sm group ${
                  selectedRequest?.id === req.id 
                    ? 'border-gwu-blue bg-gwu-blue text-white shadow-lg scale-[1.02]' 
                    : 'border-gray-100 bg-white hover:border-gwu-gold'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-widest ${
                    selectedRequest?.id === req.id ? 'bg-white/20 text-white' : 'bg-gwu-buff/20 text-gwu-buff'
                  }`}>
                    {req.profiles?.school || 'Student'}
                  </span>
                  {req.status === 'Submitted' && (
                    <span className="text-[10px] font-black text-green-500 uppercase">✓ Submitted</span>
                  )}
                </div>
                <h3 className={`font-bold text-lg leading-tight ${selectedRequest?.id === req.id ? 'text-white' : 'text-gwu-blue'}`}>
                  {req.profiles?.email}
                </h3>
                <p className={`text-xs mt-2 font-medium opacity-70 ${selectedRequest?.id === req.id ? 'text-white' : 'text-gray-500'}`}>
                  Relationship: {req.relationship}
                </p>
              </button>
            ))}
          </div>

          {/* Submission Form */}
          <div className="lg:col-span-2">
            {selectedRequest ? (
              <div className="bg-white p-10 rounded-2xl border-t-8 border-t-[#00314a] shadow-2xl">
                <div className="mb-8">
                  <h2 className="text-3xl font-black text-[#00314a] tracking-tight uppercase">Submit Recommendation</h2>
                  <p className="text-gray-500 mt-2">For: <span className="font-bold text-gwu-buff">{selectedRequest.profiles?.email}</span></p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <label className="text-xs font-black uppercase tracking-widest text-gray-400 block mb-3">Your Recommendation Letter</label>
                    <textarea
                      required
                      className="w-full h-96 p-6 rounded-xl border border-gray-200 focus:ring-2 focus:ring-gwu-blue focus:border-transparent outline-none transition-all resize-none text-gray-800 font-medium leading-relaxed"
                      placeholder="Enter your recommendation text here..."
                      value={content}
                      onChange={e => setContent(e.target.value)}
                      disabled={selectedRequest.status === 'Submitted'}
                    />
                    {selectedRequest.status === 'Submitted' && (
                      <p className="mt-4 text-sm text-green-600 font-bold uppercase tracking-widest flex items-center gap-2">
                        <span>✓</span> This recommendation has already been submitted.
                      </p>
                    )}
                  </div>

                  {selectedRequest.status !== 'Submitted' && (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-[#00314a] text-white py-5 rounded-xl font-black uppercase tracking-[0.2em] hover:bg-gwu-blue transition-all active:scale-95 shadow-xl disabled:opacity-50"
                    >
                      {submitting ? 'Submitting...' : 'Complete & Submit'}
                    </button>
                  )}
                </form>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-center opacity-60">
                <div className="text-4xl mb-4">✍️</div>
                <h3 className="text-xl font-bold text-gwu-blue uppercase tracking-widest">Select a Request</h3>
                <p className="text-sm text-gray-500 max-w-xs mt-2">Choose a student from the list on the left to begin your recommendation.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
