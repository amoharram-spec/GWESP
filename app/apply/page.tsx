'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'

export default function ApplyPage() {
  const router = useRouter()
  const supabase = createClient()
  const [profile, setProfile] = useState<any>(null)
  const [questions, setQuestions] = useState<any[]>([])
  const [formData, setFormData] = useState<any>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deadline, setDeadline] = useState<string | null>(null)
  const [isPastDeadline, setIsPastDeadline] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      const { data: sub } = await supabase
        .from('submissions')
        .select('*')
        .eq('profile_id', user.id)
        .single()

      if (sub && sub.responses) {
        setFormData(sub.responses)
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      
      setProfile(profile)

      if (profile) {
        const target = profile.school === 'SEAS' ? 'SEAS' : 'CCAS_GWSPH'
        const { data: questions } = await supabase
          .from('questions')
          .select('*')
          .or(`target_school.eq.ALL,target_school.eq.${target}`)
          .order('id', { ascending: true })
        
        setQuestions(questions || [])
      }

      const { data: d } = await supabase.from('settings').select('value').eq('key', 'deadline').single()
      if (d && d.value) {
        setDeadline(d.value)
        // Add 23:59:59 to make it the end of that day in local time
        const dlDate = new Date(d.value + 'T23:59:59')
        if (new Date() > dlDate) {
          setIsPastDeadline(true)
        }
      }

      setLoading(false)
    }

    fetchData()
  }, [])

  const handleInputChange = (id: string, value: string) => {
    setFormData((prev: any) => ({ ...prev, [id]: value }))
  }

  const getWordCount = (text: string) => {
    return text.trim() ? text.trim().split(/\s+/).length : 0
  }

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault()
    await submitForm('Draft')
  }

  const handleSubmitFinal = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Basic validation for word counts only on final submit
    for (const q of questions) {
      if (q.field_type === 'textarea' && q.char_count_limit) {
        const words = getWordCount(formData[q.id] || '')
        if (words > q.char_count_limit) {
          setError(`Response for "${q.question_text}" exceeds the limit of ${q.char_count_limit} words.`)
          return
        }
      }
      if (q.is_required && !formData[q.id]) {
        setError(`Please answer the required question: "${q.question_text}"`)
        return
      }
    }
    
    if (confirm('Are you sure you want to submit your final application? You will not be able to edit it later.')) {
      await submitForm('Submitted')
    }
  }

  const submitForm = async (status: 'Draft' | 'Submitted') => {
    setSubmitting(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    
    // Extract Name and GWID for top-level columns
    const nameQ = questions.find(q => q.question_text === 'Full Legal Name')
    const gwidQ = questions.find(q => q.question_text === 'GWID')

    const { error: submitError } = await supabase
      .from('submissions')
      .upsert({
        profile_id: user?.id,
        applicant_name: formData[nameQ?.id] || 'Unknown',
        applicant_email: profile?.email || 'Unknown',
        gwid: formData[gwidQ?.id] || 'Unknown',
        responses: formData,
        status: status
      }, { onConflict: 'profile_id' })

    if (submitError) {
      setError(submitError.message)
      setSubmitting(false)
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
        <div className="w-12 h-12 border-4 border-gwu-blue border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden border-t-4 border-t-gwu-gold">
        <div className="bg-gwu-blue p-10 text-white flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight">Early Selection Application</h1>
            <p className="opacity-90 mt-3 text-lg font-medium">Official Application for the {profile?.school} Program</p>
          </div>
        </div>

        {isPastDeadline ? (
          <div className="p-16 text-center space-y-6">
            <div className="text-6xl mb-4">🔒</div>
            <h2 className="text-3xl font-black text-[#00314a] uppercase tracking-tighter">Application Closed</h2>
            <p className="text-gray-500 font-medium max-w-lg mx-auto">
              The deadline for the Early Selection Program was <strong className="text-gwu-buff">{new Date(deadline + 'T23:59:59').toLocaleDateString()}</strong>. We are no longer accepting submissions or drafts for this cycle.
            </p>
          </div>
        ) : (
        <form className="p-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded bg-[#00314a]/10 flex items-center justify-center text-[#00314a] text-lg">
              📝
            </div>
            <h2 className="text-2xl font-bold text-[#00314a]">Application Responses</h2>
          </div>
          <hr className="border-t border-gwu-gold/50 mb-8" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-8">
            {questions.map((q) => (
              <div key={q.id} className={q.field_type === 'textarea' ? 'md:col-span-2 space-y-2' : 'space-y-2'}>
                <label className="block text-sm font-bold text-[#00314a]">
                  {q.question_text} {q.is_required && <span className="text-red-500 ml-1">*</span>}
                </label>
                
                {q.field_type === 'textarea' ? (
                  <div className="space-y-2">
                    <textarea
                      required={false}
                      className="w-full h-48 px-4 py-3 rounded-md border border-gray-300 focus:ring-2 focus:ring-[#00314a] focus:border-transparent outline-none transition-all resize-none font-medium text-gray-800 leading-relaxed bg-white shadow-sm"
                      placeholder="Provide your detailed response here..."
                      value={formData[q.id] || ''}
                      onChange={(e) => handleInputChange(q.id, e.target.value)}
                    />
                    {q.char_count_limit && (
                      <div className={`text-xs font-bold uppercase tracking-tighter text-right ${getWordCount(formData[q.id] || '') > q.char_count_limit ? 'text-red-500' : 'text-gray-400'}`}>
                        {getWordCount(formData[q.id] || '')} / {q.char_count_limit} words
                      </div>
                    )}
                  </div>
                ) : (
                  <input
                    type="text"
                    required={false}
                    className="w-full px-4 py-3 rounded-md border border-gray-300 focus:ring-2 focus:ring-[#00314a] focus:border-transparent outline-none transition-all font-medium bg-white text-gray-800 shadow-sm"
                    placeholder={`Enter your ${q.question_text.toLowerCase()}`}
                    value={formData[q.id] || ''}
                    onChange={(e) => handleInputChange(q.id, e.target.value)}
                  />
                )}
              </div>
            ))}
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-l-red-500 text-red-700 p-5 rounded-md text-sm font-bold mt-8">
              {error}

            </div>
          )}

          <div className="pt-10 border-t border-gray-100 flex justify-between items-center">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={submitting}
              className="text-gray-500 hover:text-gwu-blue font-bold tracking-widest uppercase text-sm px-6 py-4 transition-colors"
            >
              {submitting ? 'Saving...' : 'Save as Draft'}
            </button>
            <button
              type="button"
              onClick={handleSubmitFinal}
              disabled={submitting}
              className="bg-gwu-blue text-white px-12 py-4 rounded-lg font-extrabold hover:bg-opacity-90 transition-all active:scale-95 text-lg shadow-lg shadow-blue-900/10 border-b-4 border-b-black/20"
            >
              {submitting ? 'Processing...' : 'Submit Final Application'}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  )
}
