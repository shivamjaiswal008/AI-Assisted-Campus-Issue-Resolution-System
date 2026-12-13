import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { PriorityBadge } from '../components/Badges'
import type { ComplaintDetail, Meta, Suggestion } from '../types'

export default function NewComplaint({ meta }: { meta: Meta }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [category, setCategory] = useState('')
  const [hint, setHint] = useState<Suggestion | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  // Ask for AI suggestions shortly after the student stops typing
  useEffect(() => {
    setHint(null)
    setAiError('')
    setAiLoading(false)
    if (title.trim().length < 5 || description.trim().length < 10) return
    let current = true
    const timer = setTimeout(() => {
      setAiLoading(true)
      api<Suggestion>('/complaints/suggest', 'POST', { title, description, location })
        .then((s) => { if (current) setHint(s) })
        .catch((e) => { if (current) setAiError((e as Error).message || 'Unable to get AI suggestion.') })
        .finally(() => { if (current) setAiLoading(false) })
    }, 900)
    return () => { current = false; clearTimeout(timer) }
  }, [title, description, location])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const saved = await api<ComplaintDetail>('/complaints', 'POST', { title, description, location, category: category || null })
      navigate(`/complaints/${saved.id}`)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <h1>Report an issue</h1>
      <div className="split">
        <form className="card" onSubmit={submit}>
          <label>Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Fan not working" required minLength={5} maxLength={150} />
          </label>
          <label>Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} placeholder="What is wrong, and since when?" required minLength={10} maxLength={2000} />
          </label>
          <label>Location
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Room 204" required minLength={2} maxLength={150} />
          </label>
          <label>Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Use the suggestion</option>
              {meta.categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button disabled={busy}>{busy ? 'Submitting...' : 'Submit complaint'}</button>
        </form>
        <aside className="card ai">
          <h2>AI suggestion</h2>
          {aiLoading && <p className="muted" role="status">Getting AI suggestion...</p>}
          {aiError && <p className="error" role="alert">{aiError} You can still submit your complaint.</p>}
          {!hint && !aiLoading && !aiError && <p className="muted">Write a title and description to see the suggested category and priority.</p>}
          {hint && (
            <dl>
              <dt>Category</dt><dd>{hint.category}</dd>
              <dt>Priority</dt><dd><PriorityBadge priority={hint.priority} /> <small className="muted">{hint.reason}</small></dd>
              <dt>Department</dt><dd>{hint.department}</dd>
              <dt>Similar open issues</dt><dd>{hint.similar_count || 'None found'}</dd>
            </dl>
          )}
          <p className="muted small">The administrator checks every suggestion before deciding.</p>
        </aside>
      </div>
    </>
  )
}
