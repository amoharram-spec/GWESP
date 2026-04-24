'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { useReactToPrint } from 'react-to-print'

export default function AdminPage() {
  const router = useRouter()
  const supabase = createClient()
  const [questions, setQuestions] = useState<any[]>([])
  const [submissions, setSubmissions] = useState<any[]>([])
  const [recommenders, setRecommenders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'questions' | 'submissions' | 'settings'>('questions')
  const [selectedSub, setSelectedSub] = useState<any>(null)
  const [deadline, setDeadline] = useState('')
  const [savingDeadline, setSavingDeadline] = useState(false)
  
  const componentRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: selectedSub ? `GW_Med_App_${selectedSub.applicant_name.replace(/\s+/g, '_')}` : 'Application',
  })

  // New Question / Edit State
  const [editingQId, setEditingQId] = useState<number | null>(null)
  const [newQText, setNewQText] = useState('')
  const [newQType, setNewQType] = useState('text')
  const [newQLimit, setNewQLimit] = useState('')
  const [newQSchool, setNewQSchool] = useState('ALL')

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()
      
      if (profile?.role !== 'admin') {
        router.push('/dashboard')
        return
      }

      fetchData()
    }

    checkAdmin()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    const { data: qs } = await supabase.from('questions').select('*').order('id')
    const { data: subs } = await supabase.from('submissions').select('*').order('submitted_at', { ascending: false })
    const { data: recs } = await supabase.from('recommendations').select('*')
    const { data: d } = await supabase.from('settings').select('value').eq('key', 'deadline').single()
    
    setQuestions(qs || [])
    setSubmissions(subs || [])
    setRecommenders(recs || [])
    if (d) setDeadline(d.value)
    setLoading(false)
  }

  const handleSaveDeadline = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingDeadline(true)
    const { error } = await supabase
      .from('settings')
      .upsert({ key: 'deadline', value: deadline }, { onConflict: 'key' })
    
    if (!error) {
      alert('Deadline successfully updated!')
    }
    setSavingDeadline(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const qData = {
      question_text: newQText,
      field_type: newQType,
      char_count_limit: newQLimit ? parseInt(newQLimit) : null,
      target_school: newQSchool
    }

    if (editingQId) {
      await supabase.from('questions').update(qData).eq('id', editingQId)
      setEditingQId(null)
    } else {
      await supabase.from('questions').insert(qData)
    }

    setNewQText('')
    setNewQLimit('')
    setNewQType('text')
    setNewQSchool('ALL')
    fetchData()
  }

  const startEdit = (q: any) => {
    setEditingQId(q.id)
    setNewQText(q.question_text)
    setNewQType(q.field_type)
    setNewQLimit(q.char_count_limit?.toString() || '')
    setNewQSchool(q.target_school)
  }

  const cancelEdit = () => {
    setEditingQId(null)
    setNewQText('')
    setNewQLimit('')
    setNewQType('text')
    setNewQSchool('ALL')
  }

  const handleDeleteQuestion = async (id: number) => {
    if (confirm('Are you sure you want to delete this question?')) {
      await supabase.from('questions').delete().eq('id', id)
      fetchData()
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">
      <div className="w-12 h-12 border-4 border-gwu-blue border-t-transparent rounded-full animate-spin" />
    </div>
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-16">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-12 border-b border-gray-100 pb-8">
        <div>
          <h1 className="text-5xl font-black text-[#00314a] tracking-tighter uppercase">Admin Console</h1>
          <p className="text-gwu-buff font-bold mt-2 uppercase tracking-widest text-sm">System Management & Oversight</p>
        </div>
        
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button 
            onClick={() => setActiveTab('questions')}
            className={`px-8 py-2.5 rounded text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'questions' ? 'bg-white shadow-md text-gwu-blue' : 'opacity-50 hover:opacity-100'}`}
          >
            Questions
          </button>
          <button 
            onClick={() => setActiveTab('submissions')}
            className={`px-8 py-2.5 rounded text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'submissions' ? 'bg-white shadow-md text-gwu-blue' : 'opacity-50 hover:opacity-100'}`}
          >
            Submissions
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={`px-8 py-2.5 rounded text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'settings' ? 'bg-white shadow-md text-gwu-blue' : 'opacity-50 hover:opacity-100'}`}
          >
            Settings
          </button>
        </div>
      </div>

      {activeTab === 'settings' && (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm border-t-4 border-t-gwu-buff p-10 max-w-2xl">
          <h2 className="text-2xl font-extrabold mb-2 text-[#00314a] uppercase tracking-wider">Application Settings</h2>
          <p className="text-gray-500 text-sm font-medium mb-8">Manage global configurations for the application cycle.</p>
          
          <form onSubmit={handleSaveDeadline} className="space-y-6">
            <div>
              <label className="text-xs font-bold uppercase tracking-widest mb-2 block text-gray-400">Application Deadline (Time is 11:59 PM EST)</label>
              <input 
                type="date" 
                required 
                className="w-full px-4 py-3 rounded-md border border-gray-300 focus:ring-2 focus:ring-gwu-blue focus:border-transparent outline-none transition-all font-medium bg-white text-gray-800 shadow-sm" 
                value={deadline} 
                onChange={e => setDeadline(e.target.value)} 
              />
            </div>
            <button 
              type="submit" 
              disabled={savingDeadline}
              className="bg-gwu-blue text-white px-8 py-3 rounded-lg font-black uppercase tracking-widest hover:bg-opacity-90 transition-all active:scale-95 shadow-md disabled:opacity-50"
            >
              {savingDeadline ? 'Saving...' : 'Save Deadline'}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'questions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Add/Edit Question Form */}
          <div className="lg:col-span-1">
            <div className={`p-8 rounded-xl border-t-4 border border-gray-100 shadow-sm sticky top-24 transition-all ${editingQId ? 'bg-gwu-buff/5 border-t-gwu-buff' : 'bg-white border-t-gwu-gold'}`}>
              <h2 className="text-xl font-extrabold mb-8 text-gwu-blue uppercase tracking-wider">
                {editingQId ? 'Edit Question' : 'Question Creator'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest mb-2 block text-gray-400">Question Text</label>
                  <input required className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gwu-blue focus:border-transparent outline-none transition-all font-medium bg-white text-gray-800" value={newQText} onChange={e => setNewQText(e.target.value)} placeholder="e.g. Current GPA" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest mb-2 block text-gray-400">Type</label>
                    <select className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gwu-blue focus:border-transparent outline-none transition-all font-bold text-xs bg-white text-gray-800" value={newQType} onChange={e => setNewQType(e.target.value)}>
                      <option value="text">Short Text</option>
                      <option value="textarea">Essay (Long)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest mb-2 block text-gray-400">Limit (Words)</label>
                    <input type="number" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gwu-blue focus:border-transparent outline-none transition-all bg-white text-gray-800" value={newQLimit} onChange={e => setNewQLimit(e.target.value)} placeholder="None" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest mb-2 block text-gray-400">Target School</label>
                  <select className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gwu-blue focus:border-transparent outline-none transition-all font-bold text-xs bg-white text-gray-800" value={newQSchool} onChange={e => setNewQSchool(e.target.value)}>
                    <option value="ALL">All Schools</option>
                    <option value="SEAS">SEAS Only</option>
                    <option value="CCAS_GWSPH">CCAS/GWSPH Only</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  {editingQId && (
                    <button type="button" onClick={cancelEdit} className="flex-1 bg-gray-100 text-gray-500 px-6 py-3 rounded-lg font-extrabold hover:bg-gray-200 transition-all active:scale-95 text-xs uppercase tracking-widest">
                      Cancel
                    </button>
                  )}
                  <button type="submit" className={`flex-2 bg-gwu-blue text-white px-6 py-3 rounded-lg font-extrabold hover:bg-opacity-90 transition-all active:scale-95 shadow-md border-b-2 border-b-black/20 uppercase tracking-widest text-xs ${editingQId ? 'w-full' : 'w-full'}`}>
                    {editingQId ? 'Update Question' : 'Create Question'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Questions List */}
          <div className="lg:col-span-2 space-y-4">
            {questions.map(q => (
              <div key={q.id} className={`p-6 rounded-lg border transition-all shadow-sm flex justify-between items-center group ${editingQId === q.id ? 'bg-gwu-buff/5 border-gwu-buff' : 'bg-white border-gray-100 hover:border-gwu-gold'}`}>
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-gwu-blue text-white uppercase tracking-widest">
                      {q.target_school}
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-gwu-buff/20 text-gwu-buff uppercase tracking-widest">
                      {q.field_type}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg text-gray-800 leading-tight">{q.question_text}</h3>
                  {q.char_count_limit && <p className="text-xs font-bold text-gray-400 mt-1 uppercase tracking-tighter">Max: {q.char_count_limit} words</p>}
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                  <button 
                    onClick={() => startEdit(q)}
                    className="text-gwu-blue hover:bg-gwu-blue/5 px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-widest"
                  >
                    Edit
                  </button>
                  <button 
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-widest"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {activeTab === 'submissions' && (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm border-t-4 border-t-gwu-blue">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Applicant</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">GWID</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Recs</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Submitted At</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {submissions.map(sub => {
                const userRecs = recommenders.filter(r => r.profile_id === sub.profile_id)
                return (
                  <tr key={sub.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="font-bold text-gwu-blue">{sub.applicant_name}</div>
                      <div className="text-[10px] font-medium text-gray-400">{sub.applicant_email}</div>
                    </td>
                    <td className="px-8 py-5 font-mono text-sm font-bold text-gwu-buff">{sub.gwid}</td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-black ${userRecs.filter(r => r.status === 'Submitted').length >= 3 ? 'text-green-600' : 'text-amber-600'}`}>
                          {userRecs.filter(r => r.status === 'Submitted').length}/{userRecs.length}
                        </span>
                        <div className="flex -space-x-1">
                          {userRecs.map(r => (
                            <div key={r.id} className={`w-4 h-4 rounded-full border border-white flex items-center justify-center text-[6px] font-bold text-white uppercase ${r.status === 'Submitted' ? 'bg-green-500' : 'bg-gray-300'}`} title={`${r.name} (${r.status})`}>
                              {r.name[0]}
                            </div>
                          ))}
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-sm text-gray-500 font-medium">
                      {new Date(sub.submitted_at).toLocaleDateString()}<br/>
                      <span className="text-[10px] opacity-60">{new Date(sub.submitted_at).toLocaleTimeString()}</span>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <button 
                        onClick={() => setSelectedSub(sub)}
                        className="bg-gwu-blue text-white px-4 py-1.5 rounded text-[10px] font-black uppercase tracking-widest hover:bg-gwu-buff transition-colors"
                      >
                        View Full App
                      </button>
                    </td>
                  </tr>
                )
              })}
              {submissions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-gray-400 font-bold uppercase tracking-widest text-xs italic">No submissions received yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Full Application Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl flex flex-col">
            <div ref={componentRef} className="flex flex-col h-full overflow-hidden bg-white">
              {/* Modal Header */}
            <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-[#00314a] text-white">
              <div>
                <h2 className="text-3xl font-black tracking-tight uppercase">{selectedSub.applicant_name}</h2>
                <div className="flex gap-4 mt-1 opacity-70 text-xs font-bold uppercase tracking-widest">
                  <span>GWID: {selectedSub.gwid}</span>
                  <span>•</span>
                  <span>{selectedSub.applicant_email}</span>
                </div>
              </div>
              <button 
                onClick={() => setSelectedSub(null)}
                className="p-2 hover:bg-white/10 rounded-full transition-all text-2xl font-light"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-8 space-y-12">
              {/* Question Responses */}
              <section>
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gwu-buff mb-6 border-b border-gwu-buff/20 pb-2">Application Responses</h3>
                <div className="space-y-8">
                  {Object.entries(selectedSub.responses || {}).map(([qId, answer]: [any, any]) => {
                    const question = questions.find(q => q.id.toString() === qId)
                    return (
                      <div key={qId} className="space-y-2">
                        <p className="text-sm font-black text-gwu-blue uppercase tracking-tight">{question?.question_text || `Question ${qId}`}</p>
                        <div className="p-4 bg-gray-50 rounded-lg text-sm leading-relaxed text-gray-700 whitespace-pre-wrap border-l-4 border-gwu-gold">
                          {answer}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* Recommendation Letters */}
              <section>
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gwu-buff mb-6 border-b border-gwu-buff/20 pb-2">Recommendation Letters</h3>
                <div className="grid grid-cols-1 gap-6">
                  {recommenders.filter(r => r.profile_id === selectedSub.profile_id).map(rec => (
                    <div key={rec.id} className="p-6 rounded-xl border border-gray-100 bg-gray-50/30">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <p className="font-bold text-gwu-blue">{rec.name}</p>
                          <p className="text-[10px] font-bold text-gray-400 uppercase">{rec.relationship} • {rec.email}</p>
                        </div>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${rec.status === 'Submitted' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {rec.status}
                        </span>
                      </div>
                      {rec.content ? (
                        <div className="p-6 bg-white rounded-lg text-sm leading-relaxed text-gray-700 whitespace-pre-wrap border border-gray-100 italic shadow-inner">
                          {rec.content}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400 italic">No content submitted yet.</p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
              <button 
                onClick={() => handlePrint()}
                className="bg-white text-gwu-blue border-2 border-gwu-blue px-6 py-2.5 rounded-lg font-black uppercase tracking-widest hover:bg-gwu-blue hover:text-white transition-all flex items-center gap-2"
              >
                <span>🖨️</span> Export to PDF
              </button>
              <button 
                onClick={() => setSelectedSub(null)}
                className="bg-[#00314a] text-white px-8 py-3 rounded-lg font-black uppercase tracking-widest hover:bg-gwu-blue transition-all"
              >
                Close Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
