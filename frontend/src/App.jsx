import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileSearch,
  FileText,
  Mic,
  MicOff,
  Printer,
  Scale,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react'

const SERVICE_LABELS = {
  legal_notice: 'Legal Notice',
  rent_agreement: 'Rent Agreement',
  rti_application: 'RTI Application',
  affidavit: 'Affidavit',
  consumer_complaint: 'Consumer Complaint',
}

const SAMPLE_PROBLEMS = [
  {
    label: 'Hindi: Security deposit not returned',
    text: 'मेरे मकान मालिक ने घर खाली करने के 2 महीने बाद भी मेरा ₹45,000 सिक्योरिटी डिपॉजिट वापस नहीं किया है और फोन भी नहीं उठा रहे। मुझे क्या करना चाहिए?',
  },
  {
    label: 'Hinglish: Online product defect refund',
    text: 'Maine ek online store se ₹18,000 ka phone mangwaya tha jo kharab nikla. Support 3 weeks se refund delay kar raha hai.',
  },
  {
    label: 'English: Passport / RTI status delay',
    text: 'My municipal property mutation application has been pending for 4 months with no update. I want to file an RTI to know the status.',
  },
]

const DOCUMENT_FIELDS = {
  'Legal Notice': [
    { key: 'sender_name', label: 'Your Full Name', placeholder: 'e.g. Rohan Verma' },
    { key: 'sender_address', label: 'Your City / Address', placeholder: 'e.g. Indiranagar, Bengaluru' },
    { key: 'recipient_name', label: 'Recipient Name / Company', placeholder: 'e.g. Suresh Gupta (Landlord)' },
    { key: 'recipient_address', label: 'Recipient Address', placeholder: 'e.g. Sector 18, Noida' },
    { key: 'issue_summary', label: 'What happened & dates', placeholder: 'Vacated flat on 15 Oct, ₹45,000 deposit unpaid' },
    { key: 'demand', label: 'What you are demanding & deadline', placeholder: 'Refund ₹45,000 within 15 days' },
  ],
  'Rent Agreement': [
    { key: 'landlord_name', label: 'Landlord Name', placeholder: 'e.g. Meera Iyer' },
    { key: 'tenant_name', label: 'Tenant Name', placeholder: 'e.g. Aditya Rao' },
    { key: 'property_address', label: 'Rented Property Address', placeholder: 'Flat 302, Koramangala, Bengaluru' },
    { key: 'monthly_rent', label: 'Monthly Rent (₹)', placeholder: 'e.g. ₹22,000' },
    { key: 'security_deposit', label: 'Security Deposit (₹)', placeholder: 'e.g. ₹66,000' },
    { key: 'duration_months', label: 'Duration & Notice Period', placeholder: '11 months, 1 month notice' },
  ],
  'RTI Application': [
    { key: 'applicant_name', label: 'Applicant Full Name', placeholder: 'e.g. Priya Deshmukh' },
    { key: 'applicant_address', label: 'Postal Address', placeholder: 'e.g. Kothrud, Pune 411038' },
    { key: 'department', label: 'Public Authority / Department', placeholder: 'e.g. Municipal Corporation / PIO' },
    { key: 'subject', label: 'Subject of Information', placeholder: 'Status of application #12345' },
    { key: 'questions', label: 'Specific Questions (Point-wise)', placeholder: '1. Current file status 2. Officer responsible 3. Expected date' },
  ],
  Affidavit: [
    { key: 'deponent_name', label: 'Your Full Name (Deponent)', placeholder: 'e.g. Vikram Singh' },
    { key: 'father_or_spouse', label: 'Father / Spouse Name', placeholder: 'e.g. S/o Rajendra Singh' },
    { key: 'age_and_address', label: 'Age & Residential Address', placeholder: '29 years, Malviya Nagar, Jaipur' },
    { key: 'purpose', label: 'Purpose of Affidavit', placeholder: 'e.g. Name mismatch correction / Address proof' },
    { key: 'facts', label: 'Key Statements to Declare', placeholder: 'Both names belong to the same person...' },
  ],
  'Consumer Complaint': [
    { key: 'complainant', label: 'Your Name & Address', placeholder: 'e.g. Rohan Verma, Delhi' },
    { key: 'opposite_party', label: 'Seller / Company', placeholder: 'e.g. ABC Online Store' },
    { key: 'purchase', label: 'Purchase Date & Amount', placeholder: '5 Nov 2026, ₹18,000' },
    { key: 'problem', label: 'What went wrong', placeholder: 'Defective phone, refund delayed' },
    { key: 'relief', label: 'What you want', placeholder: 'Refund and compensation' },
  ],
}

const SPEECH_LANG_MAP = {
  Hindi: 'hi-IN',
  Marathi: 'mr-IN',
  Tamil: 'ta-IN',
  Bengali: 'bn-IN',
  Telugu: 'te-IN',
  English: 'en-IN',
}

export default function App() {
  const [activeTab, setActiveTab] = useState('describe')

  // Step 1: Describe Problem
  const [problemText, setProblemText] = useState('')
  const [preferredLang, setPreferredLang] = useState('Auto-detect')
  const [triageLoading, setTriageLoading] = useState(false)
  const [triageResult, setTriageResult] = useState(null)
  const [triageError, setTriageError] = useState('')
  const [listening, setListening] = useState(false)

  // Step 2: Draft Document
  const [docType, setDocType] = useState('Legal Notice')
  const [docLang, setDocLang] = useState('English')
  const [docAnswers, setDocAnswers] = useState({})
  const [autoFilled, setAutoFilled] = useState(false)
  const [draftLoading, setDraftLoading] = useState(false)
  const [draftResult, setDraftResult] = useState(null)
  const [draftText, setDraftText] = useState('')
  const [draftError, setDraftError] = useState('')
  const [copied, setCopied] = useState(false)

  // Step 3: Find a Lawyer
  const [lawyers, setLawyers] = useState([])
  const [filterService, setFilterService] = useState('')
  const [filterLanguage, setFilterLanguage] = useState('')
  const [filterCity, setFilterCity] = useState('')
  const [sortBy, setSortBy] = useState('default')
  const [bookingTarget, setBookingTarget] = useState(null)
  const [bookingForm, setBookingForm] = useState({ service_id: '', client_name: '', client_phone: '', notes: '' })
  const [bookingConfirmation, setBookingConfirmation] = useState(null)
  const [bookingError, setBookingError] = useState('')

  // Step 4: Red-Flag Document Check
  const [analyzeFile, setAnalyzeFile] = useState(null)
  const [analyzeText, setAnalyzeText] = useState('')
  const [analyzeLang, setAnalyzeLang] = useState('English')
  const [analyzeLoading, setAnalyzeLoading] = useState(false)
  const [analyzeResult, setAnalyzeResult] = useState(null)
  const [analyzeError, setAnalyzeError] = useState('')

  useEffect(() => {
    const params = new URLSearchParams()
    if (filterService) params.set('service', filterService)
    if (filterLanguage) params.set('language', filterLanguage)
    if (filterCity) params.set('city', filterCity)
    fetch(`/api/lawyers?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => setLawyers(data.lawyers || []))
      .catch(() => setLawyers([]))
  }, [filterService, filterLanguage, filterCity])

  const displayedLawyers = [...lawyers].sort((a, b) => {
    if (sortBy !== 'price_asc') return 0
    const priceA = filterService
      ? (a.services[filterService] ?? Number.MAX_SAFE_INTEGER)
      : Math.min(...Object.values(a.services))
    const priceB = filterService
      ? (b.services[filterService] ?? Number.MAX_SAFE_INTEGER)
      : Math.min(...Object.values(b.services))
    return priceA - priceB
  })

  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setTriageError('Voice input is not supported in this browser. Please type your problem.')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = SPEECH_LANG_MAP[preferredLang] || 'en-IN'
    recognition.interimResults = false
    setListening(true)
    setTriageError('')

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      setProblemText((prev) => (prev ? `${prev} ${transcript}` : transcript))
      setListening(false)
    }
    recognition.onerror = () => {
      setListening(false)
      setTriageError('Could not capture voice input. Please try again or type.')
    }
    recognition.onend = () => setListening(false)
    recognition.start()
  }

  const fetchWithTimeout = async (url, options = {}, timeoutMs = 40000) => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const res = await fetch(url, { ...options, signal: controller.signal })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Request failed')
      return data
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('The AI service took too long to respond. Please try again.')
      }
      throw err
    } finally {
      clearTimeout(timer)
    }
  }

  const submitTriage = async (e) => {
    e.preventDefault()
    if (!problemText.trim()) return
    setTriageLoading(true)
    setTriageError('')
    setTriageResult(null)
    try {
      const data = await fetchWithTimeout('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ problem_text: problemText, preferred_language: preferredLang }),
      })
      setTriageResult(data)
    } catch (err) {
      setTriageError(err.message)
    } finally {
      setTriageLoading(false)
    }
  }

  const submitDraft = async (e) => {
    e.preventDefault()
    setDraftLoading(true)
    setDraftError('')
    setDraftResult(null)
    try {
      const data = await fetchWithTimeout('/api/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_type: docType, answers: docAnswers, language: docLang }),
      })
      setDraftResult(data)
      setDraftText(data.document_text || '')
    } catch (err) {
      setDraftError(err.message)
    } finally {
      setDraftLoading(false)
    }
  }

  const submitAnalyze = async (e) => {
    e.preventDefault()
    setAnalyzeLoading(true)
    setAnalyzeError('')
    setAnalyzeResult(null)
    try {
      const formData = new FormData()
      if (analyzeFile) formData.append('file', analyzeFile)
      if (analyzeText.trim()) formData.append('pasted_text', analyzeText)
      formData.append('language', analyzeLang)

      const data = await fetchWithTimeout('/api/analyze-document', { method: 'POST', body: formData })
      setAnalyzeResult(data)
    } catch (err) {
      setAnalyzeError(err.message)
    } finally {
      setAnalyzeLoading(false)
    }
  }

  const openBookingModal = (lawyer) => {
    const firstService = Object.keys(lawyer.services)[0] || ''
    setBookingTarget(lawyer)
    setBookingConfirmation(null)
    setBookingError('')
    setBookingForm({
      service_id: filterService && lawyer.services[filterService] ? filterService : firstService,
      client_name: '',
      client_phone: '',
      notes: '',
    })
  }

  const submitBooking = async (e) => {
    e.preventDefault()
    setBookingError('')
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lawyer_id: bookingTarget.id,
          ...bookingForm,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Booking failed')
      setBookingConfirmation(data)
    } catch (err) {
      setBookingError(err.message)
    }
  }

  const copyDraft = () => {
    if (!draftText) return
    navigator.clipboard.writeText(draftText)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const downloadDraft = () => {
    if (!draftText) return
    const blob = new Blob([draftText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${docType.toLowerCase().replace(/\s+/g, '-')}-draft.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const printDraft = () => {
    if (!draftText) return
    const win = window.open('', '_blank', 'width=820,height=900')
    if (!win) return
    const escapedTitle = (draftResult?.title || docType)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
    const escapedBody = draftText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
    win.document.write(`<!doctype html><html><head><title>${escapedTitle}</title><style>body{font-family:Georgia,serif;margin:48px;color:#111;line-height:1.65;white-space:pre-wrap;}h1{font-family:sans-serif;font-size:18px;border-bottom:1px solid #ccc;padding-bottom:8px;margin-bottom:20px;}.note{font-family:sans-serif;font-size:11px;color:#555;margin-top:32px;border-top:1px solid #ddd;padding-top:10px;}</style></head><body><h1>${escapedTitle}</h1><div>${escapedBody}</div><div class="note">${draftResult?.disclaimer || ''}</div></body></html>`)
    win.document.close()
    win.focus()
    win.print()
  }

  return (
    <div>
      <header className="topbar">
        <div className="topbar-inner">
          <div>
            <div className="brand-kicker">AI for India · Transparent Legal Help</div>
            <h1 className="brand-title">NyayaSetu</h1>
            <p className="brand-sub">
              Describe your problem in your own language, draft standard documents, and book verified lawyers at fixed prices.
            </p>
          </div>
        </div>
      </header>

      <main className="container">
        <nav className="tabs" aria-label="NyayaSetu steps">
          <button
            className={`tab-btn ${activeTab === 'describe' ? 'active' : ''}`}
            onClick={() => setActiveTab('describe')}
          >
            <Sparkles size={18} />
            1. Describe Problem
          </button>
          <button
            className={`tab-btn ${activeTab === 'draft' ? 'active' : ''}`}
            onClick={() => setActiveTab('draft')}
          >
            <FileText size={18} />
            2. Draft Document
          </button>
          <button
            className={`tab-btn ${activeTab === 'lawyers' ? 'active' : ''}`}
            onClick={() => setActiveTab('lawyers')}
          >
            <Scale size={18} />
            3. Fixed-Price Lawyers
          </button>
          <button
            className={`tab-btn ${activeTab === 'analyze' ? 'active' : ''}`}
            onClick={() => setActiveTab('analyze')}
          >
            <FileSearch size={18} />
            Bonus: Red-Flag Check
          </button>
        </nav>

        {/* TAB 1: DESCRIBE PROBLEM */}
        {activeTab === 'describe' && (
          <section className="card">
            <h2 className="section-title">1. Describe your legal problem</h2>
            <p className="section-desc">
              Type or speak in Hindi, Hinglish, English, or any Indian regional language. Gemini identifies the matter and explains the process simply.
            </p>

            <div className="chip-row">
              {SAMPLE_PROBLEMS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  className="chip"
                  onClick={() => setProblemText(sample.text)}
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <form onSubmit={submitTriage}>
              <div className="grid-2" style={{ marginBottom: '0.85rem' }}>
                <div>
                  <label htmlFor="pref-lang">Response Language</label>
                  <select
                    id="pref-lang"
                    value={preferredLang}
                    onChange={(e) => setPreferredLang(e.target.value)}
                  >
                    <option value="Auto-detect">Auto-detect (Same as my input)</option>
                    <option value="Hindi">Hindi (हिन्दी)</option>
                    <option value="English">English</option>
                    <option value="Marathi">Marathi (मराठी)</option>
                    <option value="Tamil">Tamil (தமிழ்)</option>
                    <option value="Bengali">Bengali (বাংলা)</option>
                    <option value="Telugu">Telugu (తెలుగు)</option>
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button
                    type="button"
                    className={`btn btn-mic ${listening ? 'listening' : ''}`}
                    onClick={handleVoiceInput}
                  >
                    {listening ? <MicOff size={17} /> : <Mic size={17} />}
                    {listening ? 'Listening...' : 'Speak Your Problem'}
                  </button>
                </div>
              </div>

              <label htmlFor="problem-input">Your Situation</label>
              <textarea
                id="problem-input"
                rows={4}
                placeholder="Describe what happened in your own words..."
                value={problemText}
                onChange={(e) => setProblemText(e.target.value)}
                required
              />

              <div style={{ marginTop: '1rem' }}>
                <button type="submit" className="btn btn-primary" disabled={triageLoading}>
                  <Sparkles size={17} />
                  {triageLoading ? 'Analyzing with Gemini...' : 'Identify Matter & Next Steps'}
                </button>
              </div>
            </form>

            {triageError && <div className="alert-error">{triageError}</div>}

            {triageResult && (
              <div className="card" style={{ marginTop: '1.25rem', background: '#f8fafc' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <span className="badge badge-teal">{triageResult.matter_category}</span>
                  <span className="badge badge-amber">Urgency: {triageResult.urgency_level}</span>
                  <span className="badge badge-green">{triageResult.typical_cost_note}</span>
                </div>
                <p style={{ margin: '0 0 0.85rem', fontWeight: 500 }}>{triageResult.plain_summary}</p>
                <strong>Simple Step-by-Step Process:</strong>
                <ol style={{ margin: '0.4rem 0 1rem', paddingLeft: '1.25rem' }}>
                  {(triageResult.step_by_step_process || []).map((step, i) => (
                    <li key={i} style={{ marginBottom: '0.3rem' }}>{step}</li>
                  ))}
                </ol>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      const mapped = SERVICE_LABELS[triageResult.recommended_service_id]
                      if (mapped && DOCUMENT_FIELDS[mapped]) {
                        setDocType(mapped)
                        const raw = triageResult.extracted_draft_fields || {}
                        const validKeys = new Set(DOCUMENT_FIELDS[mapped].map((f) => f.key))
                        const prefilled = {}
                        for (const [k, v] of Object.entries(raw)) {
                          if (validKeys.has(k) && typeof v === 'string' && v.trim()) {
                            prefilled[k] = v.trim()
                          }
                        }
                        setDocAnswers(prefilled)
                        setAutoFilled(Object.keys(prefilled).length > 0)
                        setDraftResult(null)
                        setDraftText('')
                      }
                      setActiveTab('draft')
                    }}
                  >
                    <FileText size={16} />
                    Draft {triageResult.recommended_document}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setFilterService(triageResult.recommended_service_id || '')
                      setActiveTab('lawyers')
                    }}
                  >
                    <Scale size={16} />
                    Compare Fixed-Price Lawyers
                  </button>
                </div>

                <div className="disclaimer">{triageResult.disclaimer}</div>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: DRAFT DOCUMENT */}
        {activeTab === 'draft' && (
          <section className="card">
            <h2 className="section-title">2. Draft a standard legal document</h2>
            <p className="section-desc">
              Answer a few guided questions and Gemini drafts a structured template ready to review, copy, or download.
            </p>

            {autoFilled && (
              <div className="badge badge-teal" style={{ marginBottom: '1rem', padding: '0.45rem 0.8rem', borderRadius: '8px' }}>
                Pre-filled from your problem description — review or edit any field below before generating.
              </div>
            )}

            <form onSubmit={submitDraft}>
              <div className="grid-2" style={{ marginBottom: '1rem' }}>
                <div>
                  <label htmlFor="doc-type">Document Type</label>
                  <select
                    id="doc-type"
                    value={docType}
                    onChange={(e) => {
                      setDocType(e.target.value)
                      setDocAnswers({})
                      setAutoFilled(false)
                    }}
                  >
                    {Object.keys(DOCUMENT_FIELDS).map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="doc-lang">Draft Language</label>
                  <select
                    id="doc-lang"
                    value={docLang}
                    onChange={(e) => setDocLang(e.target.value)}
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi (हिन्दी)</option>
                    <option value="Marathi">Marathi</option>
                    <option value="Tamil">Tamil</option>
                    <option value="Bengali">Bengali</option>
                  </select>
                </div>
              </div>

              <div className="grid-2">
                {DOCUMENT_FIELDS[docType].map((field) => (
                  <div key={field.key}>
                    <label htmlFor={field.key}>{field.label}</label>
                    <input
                      id={field.key}
                      type="text"
                      placeholder={field.placeholder}
                      value={docAnswers[field.key] || ''}
                      onChange={(e) =>
                        setDocAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '1.15rem' }}>
                <button type="submit" className="btn btn-primary" disabled={draftLoading}>
                  <FileText size={17} />
                  {draftLoading ? 'Drafting Document...' : `Generate ${docType}`}
                </button>
              </div>
            </form>

            {draftError && <div className="alert-error">{draftError}</div>}

            {draftResult && (
              <div style={{ marginTop: '1.35rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', marginBottom: '0.65rem' }}>
                  <h3 style={{ margin: 0 }}>{draftResult.title}</h3>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="button" className="btn btn-secondary" onClick={copyDraft}>
                      <Copy size={15} />
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={downloadDraft}>
                      <Download size={15} />
                      Download .txt
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={printDraft}>
                      <Printer size={15} />
                      Print / Save PDF
                    </button>
                  </div>
                </div>

                <label htmlFor="editable-draft">Review & Edit Draft Before Downloading</label>
                <textarea
                  id="editable-draft"
                  className="draft-box"
                  rows={16}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                />

                {draftResult.review_checklist?.length > 0 && (
                  <div style={{ marginTop: '0.85rem' }}>
                    <strong>Before You Sign / Send:</strong>
                    <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                      {draftResult.review_checklist.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="disclaimer">{draftResult.disclaimer}</div>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: FIXED-PRICE LAWYERS */}
        {activeTab === 'lawyers' && (
          <section className="card">
            <h2 className="section-title">3. Compare verified lawyers with fixed prices</h2>
            <p className="section-desc">
              Published prices per service—no bargaining, no guesswork. Court appearances list transparent per-hearing rates.
            </p>

            <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
              <div>
                <label htmlFor="filter-service">Filter by Service</label>
                <select
                  id="filter-service"
                  value={filterService}
                  onChange={(e) => setFilterService(e.target.value)}
                >
                  <option value="">All Services</option>
                  {Object.entries(SERVICE_LABELS).map(([id, label]) => (
                    <option key={id} value={id}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="filter-lang">Filter by Language</label>
                <select
                  id="filter-lang"
                  value={filterLanguage}
                  onChange={(e) => setFilterLanguage(e.target.value)}
                >
                  <option value="">All Languages</option>
                  <option value="Hindi">Hindi</option>
                  <option value="English">English</option>
                  <option value="Marathi">Marathi</option>
                  <option value="Tamil">Tamil</option>
                  <option value="Bengali">Bengali</option>
                  <option value="Kannada">Kannada</option>
                </select>
              </div>
              <div>
                <label htmlFor="filter-city">Filter by City</label>
                <select
                  id="filter-city"
                  value={filterCity}
                  onChange={(e) => setFilterCity(e.target.value)}
                >
                  <option value="">All Cities</option>
                  <option value="New Delhi">New Delhi</option>
                  <option value="Pune">Pune</option>
                  <option value="Bengaluru">Bengaluru</option>
                  <option value="Kolkata">Kolkata</option>
                  <option value="Chennai">Chennai</option>
                </select>
              </div>
              <div>
                <label htmlFor="sort-by">Sort By</label>
                <select
                  id="sort-by"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="default">Recommended</option>
                  <option value="price_asc">Lowest Fixed Price</option>
                </select>
              </div>
            </div>

            <div className="grid-3">
              {displayedLawyers.map((lawyer) => (
                <div key={lawyer.id} className="lawyer-card">
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{lawyer.name}</h3>
                      <span className="badge badge-teal">
                        <ShieldCheck size={13} /> Demo profile
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                      Bar ID: {lawyer.bar_council_id} · {lawyer.city} · {lawyer.experience_years} yrs
                    </div>
                    <div style={{ fontSize: '0.82rem', marginTop: '0.4rem' }}>
                      <strong>Languages:</strong> {lawyer.languages.join(', ')}
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--muted)', margin: '0.5rem 0' }}>
                      {lawyer.bio}
                    </p>

                    <div className="price-table">
                      {Object.entries(lawyer.services).map(([svc, price]) => (
                        <div key={svc} className="price-row">
                          <span>{SERVICE_LABELS[svc] || svc}</span>
                          <strong>₹{price.toLocaleString('en-IN')}</strong>
                        </div>
                      ))}
                      <div className="price-row" style={{ color: 'var(--amber)' }}>
                        <span>Court Hearing (per hearing)</span>
                        <strong>₹{lawyer.court_hearing_rate.toLocaleString('en-IN')}</strong>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => openBookingModal(lawyer)}
                  >
                    <UserCheck size={16} />
                    Book at Fixed Price
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: BONUS RED-FLAG CHECK */}
        {activeTab === 'analyze' && (
          <section className="card">
            <h2 className="section-title">Bonus: Legal Document Red-Flag Check</h2>
            <p className="section-desc">
              Upload any agreement, notice, or offer letter (PDF, image, or text) to get a plain-language summary with risky clauses highlighted.
            </p>

            <div className="chip-row">
              <button
                type="button"
                className="chip"
                onClick={() =>
                  setAnalyzeText(
                    '1. Lock-in period is 11 months. If Tenant vacates early, entire 3-month security deposit of ₹75,000 is forfeited.\n2. Landlord may enter the premises at any time without prior notice and increase rent by 20% at sole discretion.\n3. Tenant is solely responsible for all structural repairs and plumbing defects regardless of cause.'
                  )
                }
              >
                Sample: One-sided Rental Clauses
              </button>
            </div>

            <form onSubmit={submitAnalyze}>
              <div className="grid-2" style={{ marginBottom: '0.85rem' }}>
                <div>
                  <label htmlFor="doc-upload">Upload File (PDF, PNG, JPG, TXT)</label>
                  <input
                    id="doc-upload"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
                    onChange={(e) => setAnalyzeFile(e.target.files?.[0] || null)}
                  />
                </div>
                <div>
                  <label htmlFor="analyze-lang">Summary Language</label>
                  <select
                    id="analyze-lang"
                    value={analyzeLang}
                    onChange={(e) => setAnalyzeLang(e.target.value)}
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi (हिन्दी)</option>
                    <option value="Marathi">Marathi</option>
                    <option value="Tamil">Tamil</option>
                    <option value="Bengali">Bengali</option>
                  </select>
                </div>
              </div>

              <label htmlFor="analyze-text">Or Paste Document Text</label>
              <textarea
                id="analyze-text"
                rows={4}
                placeholder="Paste contract clauses, rent terms, or legal notice text here..."
                value={analyzeText}
                onChange={(e) => setAnalyzeText(e.target.value)}
              />

              <div style={{ marginTop: '1rem' }}>
                <button type="submit" className="btn btn-primary" disabled={analyzeLoading}>
                  <FileSearch size={17} />
                  {analyzeLoading ? 'Scanning for Red Flags...' : 'Summarize & Highlight Red Flags'}
                </button>
              </div>
            </form>

            {analyzeError && <div className="alert-error">{analyzeError}</div>}

            {analyzeResult && (
              <div className="card" style={{ marginTop: '1.25rem', background: '#f8fafc' }}>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.65rem' }}>
                  <span className="badge badge-teal">{analyzeResult.document_kind}</span>
                  <span
                    className={`badge ${analyzeResult.overall_risk === 'High'
                      ? 'badge-red'
                      : analyzeResult.overall_risk === 'Medium'
                        ? 'badge-amber'
                        : 'badge-green'
                      }`}
                  >
                    Overall Risk: {analyzeResult.overall_risk}
                  </span>
                </div>

                <p style={{ margin: '0 0 0.85rem' }}>{analyzeResult.plain_language_summary}</p>

                {analyzeResult.key_obligations?.length > 0 && (
                  <div style={{ marginBottom: '0.9rem' }}>
                    <strong>Key Obligations:</strong>
                    <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                      {analyzeResult.key_obligations.map((ob, i) => (
                        <li key={i}>{ob}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <strong>Highlighted Red Flags ({analyzeResult.red_flags?.length || 0}):</strong>
                {(analyzeResult.red_flags || []).map((flag, i) => (
                  <div
                    key={i}
                    className={`red-flag-item ${(flag.severity || 'medium').toLowerCase()}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                      <AlertTriangle size={16} />
                      [{flag.severity}] {flag.clause_or_issue}
                    </div>
                    <p style={{ margin: '0.3rem 0' }}>{flag.explanation}</p>
                    <div style={{ fontSize: '0.86rem' }}>
                      <strong>Suggested action:</strong> {flag.suggested_action}
                    </div>
                  </div>
                ))}

                <div className="disclaimer">{analyzeResult.disclaimer}</div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* BOOKING MODAL */}
      {bookingTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            {!bookingConfirmation ? (
              <form onSubmit={submitBooking}>
                <h3 style={{ marginTop: 0 }}>Book {bookingTarget.name}</h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginTop: '-0.35rem' }}>
                  Bar Council ID: {bookingTarget.bar_council_id} · Fixed-price guarantee
                </p>

                <div style={{ marginBottom: '0.8rem' }}>
                  <label htmlFor="bk-service">Select Service</label>
                  <select
                    id="bk-service"
                    value={bookingForm.service_id}
                    onChange={(e) => setBookingForm({ ...bookingForm, service_id: e.target.value })}
                  >
                    {Object.entries(bookingTarget.services).map(([svc, price]) => (
                      <option key={svc} value={svc}>
                        {SERVICE_LABELS[svc] || svc} — ₹{price.toLocaleString('en-IN')}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ marginBottom: '0.8rem' }}>
                  <label htmlFor="bk-name">Your Name</label>
                  <input
                    id="bk-name"
                    type="text"
                    required
                    value={bookingForm.client_name}
                    onChange={(e) => setBookingForm({ ...bookingForm, client_name: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom: '0.8rem' }}>
                  <label htmlFor="bk-phone">Phone / WhatsApp</label>
                  <input
                    id="bk-phone"
                    type="tel"
                    required
                    placeholder="+91 98XXXXXXXX"
                    value={bookingForm.client_phone}
                    onChange={(e) => setBookingForm({ ...bookingForm, client_phone: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label htmlFor="bk-notes">Brief Note (Optional)</label>
                  <textarea
                    id="bk-notes"
                    rows={2}
                    value={bookingForm.notes}
                    onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  />
                </div>

                {bookingError && <div className="alert-error">{bookingError}</div>}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setBookingTarget(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Confirm Fixed-Price Booking
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--green)' }}>
                  <CheckCircle2 size={22} />
                  <h3 style={{ margin: 0 }}>Demo request saved</h3>
                </div>
                <p style={{ fontSize: '0.92rem' }}>
                  Reference ID: <strong>{bookingConfirmation.booking_id}</strong>
                </p>
                <div className="price-table">
                  <div className="price-row">
                    <span>Lawyer</span>
                    <strong>{bookingConfirmation.lawyer_name}</strong>
                  </div>
                  <div className="price-row">
                    <span>Service</span>
                    <strong>{SERVICE_LABELS[bookingConfirmation.service_id] || bookingConfirmation.service_id}</strong>
                  </div>
                  <div className="price-row">
                    <span>Locked Fixed Price</span>
                    <strong>₹{bookingConfirmation.fixed_price_inr.toLocaleString('en-IN')}</strong>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setBookingTarget(null)}
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
