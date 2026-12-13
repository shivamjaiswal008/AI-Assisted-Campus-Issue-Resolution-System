import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { api, token } from './api'
import Layout from './components/Layout'
import ComplaintPage from './pages/ComplaintPage'
import Complaints from './pages/Complaints'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import NewComplaint from './pages/NewComplaint'
import Staff from './pages/Staff'
import type { Meta, User } from './types'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [meta, setMeta] = useState<Meta | null>(null)
  const [checking, setChecking] = useState(Boolean(token.get()))
  const [metaLoading, setMetaLoading] = useState(false)
  const [metaError, setMetaError] = useState('')
  const [metaRetry, setMetaRetry] = useState(0)

  useEffect(() => {
    if (!token.get()) return
    api<User>('/auth/me').then(setUser).catch(() => {}).finally(() => setChecking(false))
  }, [])

  useEffect(() => {
    if (!user) return

    let active = true
    setMeta(null)
    setMetaError('')
    setMetaLoading(true)

    api<Meta>('/meta')
      .then((data) => {
        if (active) setMeta(data)
      })
      .catch((error: unknown) => {
        if (active) {
          setMetaError(error instanceof Error ? error.message : 'Unable to load application data.')
        }
      })
      .finally(() => {
        if (active) setMetaLoading(false)
      })

    return () => {
      active = false
    }
  }, [user, metaRetry])

  function logout() {
    token.clear()
    setUser(null)
    setMeta(null)
    setMetaError('')
    window.history.replaceState(null, '', '/')
  }

  if (checking) return <p className="center">Loading…</p>
  if (!user) return <Login onLogin={setUser} />

  if (metaLoading && !meta) return <p className="center">Loading application data…</p>

  if (metaError && !meta) {
    return (
      <div className="center">
        <p>Unable to load application data: {metaError}</p>
        <button onClick={() => setMetaRetry((value) => value + 1)}>Retry</button>
      </div>
    )
  }

  if (!meta) return <p className="center">Loading application data…</p>

  const home = user.role === 'admin' ? '/dashboard' : '/complaints'
  return (
    <Layout user={user} onLogout={logout}>
      <Routes>
        <Route path="/complaints" element={<Complaints user={user} meta={meta} />} />
        <Route path="/complaints/:id" element={<ComplaintPage user={user} meta={meta} />} />
        {user.role === 'student' && <Route path="/new" element={<NewComplaint meta={meta} />} />}
        {user.role === 'admin' && <Route path="/dashboard" element={<Dashboard />} />}
        {user.role === 'admin' && <Route path="/staff" element={<Staff meta={meta} />} />}
        <Route path="*" element={<Navigate to={home} replace />} />
      </Routes>
    </Layout>
  )
}
