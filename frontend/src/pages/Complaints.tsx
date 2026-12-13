import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, formatDate } from '../api'
import { PriorityBadge, StatusBadge } from '../components/Badges'
import type { Complaint, Meta, User } from '../types'

export default function Complaints({ user, meta }: { user: User; meta: Meta }) {
  const [rows, setRows] = useState<Complaint[] | null>(null)
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [overdue, setOverdue] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true // ignore answers that arrive after the filters changed
    const query = new URLSearchParams({ status, q, overdue: String(overdue) })
    const load = () => api<Complaint[]>(`/complaints?${query}`)
      .then((data) => { if (current) { setRows(data); setError('') } })
      .catch((e) => { if (current) setError(e.message) })
    const first = setTimeout(load, 250)
    const timer = setInterval(load, 10000)
    return () => { current = false; clearTimeout(first); clearInterval(timer) }
  }, [status, q, overdue])

  return (
    <>
      <div className="heading">
        <h1>{user.role === 'staff' ? 'My assigned tasks' : user.role === 'student' ? 'My complaints' : 'All complaints'}</h1>
        {user.role === 'student' && <Link className="button" to="/new">Report an issue</Link>}
      </div>
      <div className="filters">
        <input placeholder="Search title, location or category" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          {meta.statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
        <label className="check">
          <input type="checkbox" checked={overdue} onChange={(e) => setOverdue(e.target.checked)} /> Overdue only
        </label>
      </div>
      {error && <p className="error">{error}</p>}
      {rows === null && !error && <p>Loading…</p>}
      {rows?.length === 0 && <p className="card muted">No complaints match. Clear the filters or report a new issue.</p>}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Issue</th><th>Location</th><th>Priority</th><th>Status</th><th>Assigned to</th><th>Due</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>#{c.id}</td>
                  <td><Link to={`/complaints/${c.id}`}>{c.title}</Link><small className="muted">{c.category}</small></td>
                  <td>{c.location}</td>
                  <td><PriorityBadge priority={c.priority} /></td>
                  <td><StatusBadge status={c.status} /></td>
                  <td>{c.assignee_name ?? '—'}</td>
                  <td>{formatDate(c.due_at)}{c.overdue && <small className="late">{c.resolved_at ? 'Resolved late' : 'Overdue'}</small>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
