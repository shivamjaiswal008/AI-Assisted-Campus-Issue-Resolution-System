import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, formatDate } from '../api'
import { PriorityBadge, StatusBadge } from '../components/Badges'
import type { ComplaintDetail, Meta, Priority, User } from '../types'

export default function ComplaintPage({ user, meta }: { user: User; meta: Meta }) {
  const { id } = useParams()
  const [c, setC] = useState<ComplaintDetail | null>(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [actionBusy, setActionBusy] = useState(false)
  const actionLock = useRef(false)

  const load = useCallback(() => {
    api<ComplaintDetail>(`/complaints/${id}`)
      .then((data) => { setC(data); setError('') })
      .catch((e) => setError(e.message))
  }, [id])

  useEffect(() => {
    setC(null)
    setNote('')
    load()
    const timer = setInterval(load, 10000)
    return () => clearInterval(timer)
  }, [load])

  async function send(action: string, body: unknown) {
    if (actionLock.current) return
    actionLock.current = true
    setActionBusy(true)
    try {
      setC(await api<ComplaintDetail>(`/complaints/${id}/${action}`, 'PATCH', body))
      setError('')
      setNote('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      actionLock.current = false
      setActionBusy(false)
    }
  }

  if (!c || String(c.id) !== id) {
    return (
      <div>
        <p className={error ? 'error' : ''} role={error ? 'alert' : 'status'}>
          {error || 'Loading...'}
        </p>
        {error && <button onClick={load}>Retry</button>}
      </div>
    )
  }

  const open = c.status !== 'Resolved' && c.status !== 'Closed'
  const label: Record<string, string> = {
    'Under Review': 'Start review',
    'In Progress': c.status === 'Resolved' ? 'Reopen' : 'Start work',
    Resolved: 'Mark resolved',
    Closed: user.role === 'student' ? 'Confirm fixed and close' : 'Close complaint',
  }

  return (
    <>
      <p><Link to="/complaints">Back to list</Link></p>
      <div className="heading">
        <h1>#{c.id} {c.title}</h1>
        <div className="badges"><StatusBadge status={c.status} /><PriorityBadge priority={c.priority} />{c.overdue && <span className="badge p-urgent">{c.resolved_at ? 'Resolved late' : 'Overdue'}</span>}</div>
      </div>
      <ol className="steps" aria-label="Progress">
        {meta.statuses.map((s, i) => (
          <li key={s} className={i <= meta.statuses.indexOf(c.status) ? 'done' : ''}>{s}</li>
        ))}
      </ol>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="split">
        <div className="stack">
          <section className="card">
            <p className="description">{c.description}</p>
            <dl>
              <dt>Location</dt><dd>{c.location}</dd>
              <dt>Category</dt><dd>{c.category}</dd>
              <dt>Reported by</dt><dd>{c.student_name}, {formatDate(c.created_at)}</dd>
              <dt>Resolve by</dt><dd>{formatDate(c.due_at)}</dd>
              <dt>Assigned to</dt><dd>{c.assignee_name ? `${c.assignee_name} (${c.department_name})` : 'Not assigned yet'}</dd>
              {c.resolution_note && <><dt>Work done</dt><dd>{c.resolution_note}</dd></>}
            </dl>
          </section>

          {c.next_statuses.length > 0 && (
            <section className="card">
              <h2>Update status</h2>
              <label>Note
                <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000}
                  placeholder={c.status === 'In Progress' ? 'What work was done? (needed to resolve)' : c.status === 'Resolved' ? 'Needed only to reopen: what is still wrong?' : 'Optional'} />
              </label>
              <div className="row">
                {c.next_statuses.map((s) => (
                  <button key={s} disabled={actionBusy} onClick={() => send('status', { status: s, note })}>{actionBusy ? 'Updating...' : label[s] ?? s}</button>
                ))}
              </div>
            </section>
          )}

          <section className="card">
            <h2>History</h2>
            <ul className="history">
              {c.history.map((h, i) => (
                <li key={i}>
                  <StatusBadge status={h.status} />
                  <div>{h.note && <p>{h.note}</p>}<small className="muted">{h.user_name} Â· {formatDate(h.created_at)}</small></div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {user.role === 'admin' && c.ai && (
          <div className="stack">
            <section className="card ai">
              <h2>AI suggestion</h2>
              <dl>
                <dt>Category</dt><dd>{c.ai.category}{c.ai.confidence ? ` (${Math.round(c.ai.confidence * 100)}% sure)` : ''}</dd>
                <dt>Priority</dt><dd>{c.ai.priority} <small className="muted">{c.ai.reason}</small></dd>
                <dt>Department</dt><dd>{c.ai.department}</dd>
                <dt>Engine</dt><dd>{c.ai.engine}</dd>
              </dl>
              <h3>Similar open complaints</h3>
              {c.ai.similar?.length ? (
                <ul className="plain">
                  {c.ai.similar.map((s) => (
                    <li key={s.id}><Link to={`/complaints/${s.id}`}>#{s.id} {s.title}</Link>
                      <small className="muted">{s.location} Â· {s.status} Â· {Math.round(s.score * 100)}% match</small></li>
                  ))}
                </ul>
              ) : <p className="muted">None found.</p>}
            </section>
            {open && <Review key={`r${c.id}`} c={c} meta={meta} busy={actionBusy} onSave={(body) => send('review', body)} />}
            {open && <Assign key={`a${c.id}`} c={c} meta={meta} busy={actionBusy} onSave={(body) => send('assign', body)} />}
          </div>
        )}
      </div>
    </>
  )
}

interface FormProps { c: ComplaintDetail; meta: Meta; busy: boolean; onSave: (body: unknown) => void }

function Review({ c, meta, busy, onSave }: FormProps) {
  const [category, setCategory] = useState(c.category)
  const [priority, setPriority] = useState<Priority>(c.priority)
  const [location, setLocation] = useState(c.location)
  return (
    <form className="card" onSubmit={(e: FormEvent) => { e.preventDefault(); if (!busy) onSave({ category, priority, location }) }}>
      <h2>Review</h2>
      <label>Category
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {meta.categories.map((x) => <option key={x}>{x}</option>)}
        </select>
      </label>
      <label>Final priority
        <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
          {['Low', 'Medium', 'High', 'Urgent'].map((x) => <option key={x}>{x}</option>)}
        </select>
      </label>
      <label>Location
        <input value={location} onChange={(e) => setLocation(e.target.value)} required minLength={2} />
      </label>
      <button disabled={busy}>{busy ? 'Saving...' : 'Save review'}</button>
    </form>
  )
}

function Assign({ c, meta, busy, onSave }: FormProps) {
  const [staff, setStaff] = useState<User[]>([])
  const suggested = meta.departments.find((d) => d.name === c.ai?.department)
  const [dept, setDept] = useState(String(c.department_id ?? suggested?.id ?? ''))
  const [person, setPerson] = useState(String(c.assignee_id ?? ''))

  useEffect(() => { api<User[]>('/staff').then(setStaff).catch(() => {}) }, [])
  const members = staff.filter((s) => s.is_active && String(s.department?.id) === dept)

  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); if (!busy) onSave({ department_id: Number(dept), assignee_id: Number(person) }) }}>
      <h2>Assign</h2>
      <label>Department
        <select value={dept} onChange={(e) => { setDept(e.target.value); setPerson('') }} required>
          <option value="">Choose department</option>
          {meta.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </label>
      <label>Staff member
        <select value={person} onChange={(e) => setPerson(e.target.value)} required>
          <option value="">{dept && !members.length ? 'No staff in this department' : 'Choose staff'}</option>
          {members.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <button disabled={busy}>{busy ? 'Assigning...' : 'Assign task'}</button>
    </form>
  )
}
