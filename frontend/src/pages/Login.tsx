import { useState, type FormEvent } from 'react'
import { api, token } from '../api'
import type { User } from '../types'

export default function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [signup, setSignup] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api<{ token: string; user: User }>(
        signup ? '/auth/register' : '/auth/login', 'POST',
        signup ? { name, email, password } : { email, password })
      token.set(result.token)
      onLogin(result.user)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <section className="intro">
        <h1>AI-Assisted Campus Issue Resolution & Operational Intelligence System</h1>
        <p>Report a broken fan, a dirty washroom or a Wi-Fi fault, and follow it until it is fixed.</p>
      </section>
      <form className="card" onSubmit={submit}>
        <h2>{signup ? 'Create a student account' : 'Log in'}</h2>
        {signup && (
          <label>Full name
            <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
          </label>
        )}
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Please wait...' : signup ? 'Create account' : 'Log in'}</button>
        <button type="button" className="link" disabled={busy} onClick={() => { setSignup((current) => !current); setName(''); setEmail(''); setPassword(''); setError('') }}>
          {signup ? 'I already have an account' : 'New student? Create an account'}
        </button>
      </form>
    </div>
  )
}
