import { useEffect, useState } from 'react'
import { api } from '../api'
import type { Analytics, Count } from '../types'

export default function Dashboard() {
  const [data, setData] = useState<Analytics | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true

    const load = async () => {
      try {
        const result = await api<Analytics>('/analytics')
        if (active) {
          setData(result)
          setError('')
        }
      } catch (e) {
        if (active) {
          setError((e as Error).message || 'Unable to load dashboard data.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    const timer = setInterval(() => { void load() }, 10000)

    return () => {
      active = false
      clearInterval(timer)
    }
  }, [retry])

  if (!data) {
    if (loading) return <p>Loading dashboard...</p>

    return (
      <div className="center">
        <p className="error" role="alert">
          Unable to load dashboard: {error}
        </p>
        <button type="button" onClick={() => {
          setLoading(true)
          setRetry((value) => value + 1)
        }}>
          Retry
        </button>
      </div>
    )
  }

  const tiles = [
    ['Total complaints', data.total],
    ['Pending', data.pending],
    ['In work', data.ongoing],
    ['Resolved', data.resolved],
    ['Overdue', data.overdue],
    ['Avg. resolution time', data.avg_resolution_hours === null ? '—' : `${data.avg_resolution_hours} h`],
    ['Resolved within SLA', data.within_sla_percent === null ? '—' : `${data.within_sla_percent}%`],
  ]

  return (
    <>
      <h1>Dashboard</h1>
      {error && (
        <p className="error" role="alert">
          Dashboard refresh failed: {error}
          {' '}
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Retry
          </button>
        </p>
      )}
      <div className="tiles">
        {tiles.map(([name, value]) => (
          <div className={`card tile ${name === 'Overdue' && data.overdue ? 'alert' : ''}`} key={name}>
            <b>{value}</b><span>{name}</span>
          </div>
        ))}
      </div>
      <div className="grid">
        <Bars title="By status" items={data.by_status} />
        <Bars title="By department" items={data.by_department} />
        <Bars title="Most reported categories" items={data.by_category} />
        <Bars title="Most affected locations" items={data.by_location} />
        <section className="card">
          <h2>Repeated problems</h2>
          {data.repeated.length === 0 && <p className="muted">No issue has been reported twice yet.</p>}
          <ul className="plain">
            {data.repeated.map((r) => (
              <li key={r.category + r.location}>{r.category} at {r.location}<small className="muted">{r.count} complaints</small></li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

function Bars({ title, items }: { title: string; items: Count[] }) {
  const max = Math.max(1, ...items.map((i) => i.count))
  return (
    <section className="card">
      <h2>{title}</h2>
      {items.length === 0 && <p className="muted">No data yet.</p>}
      {items.map((i) => (
        <div className="bar" key={i.name}>
          <span>{i.name}</span>
          <div><i style={{ width: `${(i.count / max) * 100}%` }} /></div>
          <b>{i.count}</b>
        </div>
      ))}
    </section>
  )
}
