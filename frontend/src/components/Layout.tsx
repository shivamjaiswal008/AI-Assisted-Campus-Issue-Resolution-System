import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { api, formatDate } from '../api'
import type { Notice, User } from '../types'

export default function Layout({
  user,
  onLogout,
  children,
}: {
  user: User
  onLogout: () => void
  children: ReactNode
}) {
  const [notices, setNotices] = useState<Notice[]>([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const unread = notices.filter((notice) => !notice.is_read).length

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  useEffect(() => {
    const loadNotifications = () => {
      api<Notice[]>('/notifications')
        .then(setNotices)
        .catch(() => {})
    }

    loadNotifications()

    const timer = setInterval(loadNotifications, 10000)

    return () => clearInterval(timer)
  }, [user.id])

  async function markNotificationsRead() {
    if (unread > 0) {
      try {
        await api('/notifications/read', 'POST')
        setNotices((current) =>
          current.map((notice) => ({
            ...notice,
            is_read: true,
          })),
        )
      } catch {
        // Keep notifications unread when the API request fails.
      }
    }
  }

  function toggleNotifications() {
    if (notificationsOpen) {
      markNotificationsRead()
    }

    setNotificationsOpen((current) => !current)
  }

  function closeSidebar() {
    setSidebarOpen(false)
  }

  const navigation =
    user.role === 'admin'
      ? [
          { to: '/dashboard', label: 'Dashboard', icon: '▦', end: true },
          { to: '/complaints', label: 'Complaints', icon: '▤', end: false },
          { to: '/staff', label: 'Staff Management', icon: '♙', end: false },
        ]
      : user.role === 'student'
        ? [
            { to: '/complaints', label: 'My Complaints', icon: '▤', end: true },
            { to: '/new', label: 'Report an Issue', icon: '+', end: false },
          ]
        : [
            { to: '/complaints', label: 'My Tasks', icon: '✓', end: true },
          ]

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">C</span>
          <span>Campus Resolve</span>
        </div>

        <div className="sidebar-section">WORKSPACE</div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `sidebar-link${isActive ? ' active' : ''}`
              }
              onClick={closeSidebar}
            >
              <span className="sidebar-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-profile">
            <div className="avatar">{initials || 'U'}</div>

            <div>
              <div className="sidebar-profile-name">{user.name}</div>
              <div className="sidebar-profile-role">{user.role}</div>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout"
            onClick={onLogout}
          >
            <span aria-hidden="true">↪</span>
            Log out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-heading">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((current) => !current)}
              aria-label="Toggle navigation menu"
              aria-expanded={sidebarOpen}
            >
              ☰
            </button>

            <div>
              <span className="topbar-eyebrow">CAMPUS RESOLVE</span>
              <strong>Workspace</strong>
            </div>
          </div>

          <div className="userbox">
            <div className="notification-wrap">
              <button
                type="button"
                className="notification-button"
                onClick={toggleNotifications}
                aria-expanded={notificationsOpen}
                aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
              >
                <span aria-hidden="true">♧</span>
                <span>Notifications</span>
                {unread > 0 && <span className="count">{unread}</span>}
              </button>

              {notificationsOpen && (
                <ul className="notices">
                  {notices.length === 0 && (
                    <li className="muted">No updates yet</li>
                  )}

                  {notices.map((notice) => (
                    <li
                      key={notice.id}
                      className={notice.is_read ? '' : 'unread'}
                    >
                      <Link
                        to={`/complaints/${notice.complaint_id}`}
                        onClick={() => {
                          markNotificationsRead()
                          setNotificationsOpen(false)
                        }}
                      >
                        {notice.message}
                      </Link>

                      <small className="muted">
                        {formatDate(notice.created_at)}
                      </small>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </header>

        <main className="page">{children}</main>
      </div>
    </div>
  )
}
