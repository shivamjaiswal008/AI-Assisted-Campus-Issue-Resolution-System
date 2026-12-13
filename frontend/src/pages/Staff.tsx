import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'
import type { Meta, User } from '../types'

const empty = { name: '', email: '', password: '', department_id: '' }

export default function Staff({ meta }: { meta: Meta }) {
  const [staff, setStaff] = useState<User[]>([])
  const [form, setForm] = useState(empty)
  const [message, setMessage] = useState({ text: '', bad: false })
  const [busyId, setBusyId] = useState<number | null>(null)
  const [createBusy, setCreateBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')

  async function load() {
    setLoading(true)
    setListError('')
    try {
      setStaff(await api<User[]>('/staff'))
    } catch (e) {
      setListError((e as Error).message || 'Unable to load staff members.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (createBusy) return
    setCreateBusy(true)
    try {
      await api('/staff', 'POST', { ...form, department_id: Number(form.department_id) })
      setForm(empty)
      setMessage({ text: 'Staff account created', bad: false })
      await load()
    } catch (e) {
      setMessage({ text: (e as Error).message, bad: true })
    } finally {
      setCreateBusy(false)
    }
  }

  async function toggleStatus(member: User) {
    const action = member.is_active ? 'deactivate' : 'reactivate'
    const label = member.is_active ? 'deactivate' : 'reactivate'

    if (!window.confirm(`Are you sure you want to ${label} ${member.name}?`)) return

    setBusyId(member.id)
    try {
      const updated = await api<User>(`/staff/${member.id}/${action}`, 'POST')
      setStaff((current) => current.map((s) => s.id === updated.id ? updated : s))
      setMessage({
        text: `${member.name} account ${updated.is_active ? 'reactivated' : 'deactivated'} successfully`,
        bad: false
      })
    } catch (e) {
      setMessage({ text: (e as Error).message, bad: true })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <h1>Maintenance staff</h1>
      <div className="split">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Department</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5}>Loading staff...</td></tr>
              ) : listError ? (
                <tr>
                  <td colSpan={5}>
                    <p className="error" role="alert">Unable to load staff: {listError}</p>
                    <button type="button" onClick={() => void load()}>Retry</button>
                  </td>
                </tr>
              ) : (
                <>
                  {staff.map((s) => (
                    <tr key={s.id}>
                      <td>{s.name}</td>
                      <td>{s.email}</td>
                      <td>{s.department?.name}</td>
                      <td>
                        <span className={s.is_active ? 'success' : 'error'}>
                          {s.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={busyId === s.id}
                          onClick={() => toggleStatus(s)}
                        >
                          {busyId === s.id
                            ? 'Please wait...'
                            : s.is_active ? 'Deactivate' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {staff.length === 0 && (
                    <tr><td colSpan={5}>No staff members found.</td></tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
        <form className="card" onSubmit={submit}>
          <h2>Add staff member</h2>
          <label>Name<input value={form.name} onChange={set('name')} required minLength={2} /></label>
          <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
          <label>Temporary password<input type="password" value={form.password} onChange={set('password')} required minLength={8} autoComplete="new-password" /></label>
          <label>Department
            <select value={form.department_id} onChange={set('department_id')} required>
              <option value="">Choose department</option>
              {meta.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          {message.text && <p className={message.bad ? 'error' : 'success'}>{message.text}</p>}
          <button disabled={createBusy}>{createBusy ? 'Creating...' : 'Create account'}</button>
        </form>
      </div>
    </>
  )
}
