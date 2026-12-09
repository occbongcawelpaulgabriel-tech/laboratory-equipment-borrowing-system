import { useEffect, useState } from 'react'
import { api } from './api.js'
import Login, { Logo } from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Equipment from './pages/Equipment.jsx'
import Requests from './pages/Requests.jsx'
import Returns from './pages/Returns.jsx'
import Users from './pages/Users.jsx'

// Which menu items each role sees. The PHP API still enforces the real rules.
const NAV = {
  student:   [['dashboard', 'Dashboard'], ['equipment', 'Equipment'], ['requests', 'Requests'], ['history', 'History']],
  custodian: [['dashboard', 'Dashboard'], ['requests', 'Requests'], ['status', 'Status'], ['returns', 'Returns'], ['equipment', 'Equipment']],
  admin:     [['dashboard', 'Dashboard'], ['equipment', 'Equipment'], ['users', 'Users']],
}
const STATUSES = ['all', 'pending', 'approved', 'rejected', 'returned', 'overdue']
const BLURB = {
  dashboard: 'What is out, what is broken and what people borrow most.',
  equipment: 'Every item in the lab, with its condition and availability.',
  requests: 'Ask for equipment and follow each request.',
  history: 'Everything you have borrowed so far.',
  returns: 'Record returned items and note their condition.',
  users: 'Create, edit and remove accounts.',
}

export default function App() {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState('dashboard')
  const [status, setStatus] = useState('all')
  const [statusOpen, setStatusOpen] = useState(false)
  const [drawer, setDrawer] = useState(false)

  useEffect(() => {
    api.me().then((d) => setUser(d.user)).catch(() => {}).finally(() => setReady(true))
  }, [])

  async function logout() {
    try { await api.logout() } catch { /* ignore */ }
    setUser(null); setTab('dashboard'); setStatus('all'); setStatusOpen(false); setDrawer(false)
  }

  function go(k) {
    setTab(k)
    if (k !== 'status') { setStatusOpen(false); setDrawer(false) }
  }
  function pickStatus(s) { setStatus(s); setTab('status'); setDrawer(false) }

  if (!ready) return <p className="center muted">Loading…</p>
  if (!user) return <Login onLogin={(u) => { setUser(u); setTab('dashboard') }} />

  const items = NAV[user.role]
  const title = tab === 'status' ? `Status: ${status}` : items.find(([k]) => k === tab)?.[1]
  const props = { user }

  return (
    <div className="layout">
      <aside className={drawer ? 'side open' : 'side'}>
        <span className="brand"><Logo /> LabLend</span>
        <nav>
          {items.map(([k, label]) => k === 'status' ? (
            <div key={k}>
              <button className={tab === 'status' ? 'nav on' : 'nav'} onClick={() => { setStatusOpen(!statusOpen); if (!statusOpen) setTab('status') }}>
                {label} <span className="caret">{statusOpen ? '▴' : '▾'}</span>
              </button>
              {statusOpen && (
                <div className="sub">
                  {STATUSES.map((s) => (
                    <button key={s} className={tab === 'status' && status === s ? 'subitem on' : 'subitem'} onClick={() => pickStatus(s)}>{s}</button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <button key={k} className={tab === k ? 'nav on' : 'nav'} onClick={() => go(k)}>{label}</button>
          ))}
        </nav>
        <div className="me">
          <div><b>{user.username}</b></div>
          <button className="logout" onClick={logout}>Log out</button>
        </div>
      </aside>
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}

      <div className="content">
        <header className="mobilebar">
          <button className="burger" aria-label="Menu" onClick={() => setDrawer(true)}>☰</button>
          <span className="brand dark"><Logo /> LabLend</span>
        </header>
        <div className="page">
          <div className="pagehead">
            <h1>{title}</h1>
            {BLURB[tab] && <p className="muted">{BLURB[tab]}</p>}
          </div>
          {tab === 'dashboard' && <Dashboard {...props} />}
          {tab === 'equipment' && <Equipment {...props} />}
          {tab === 'requests' && <Requests {...props} />}
          {tab === 'history' && <Requests {...props} historyOnly />}
          {tab === 'status' && <Requests key={status} {...props} historyOnly status={status} />}
          {tab === 'returns' && <Returns {...props} />}
          {tab === 'users' && <Users {...props} />}
        </div>
      </div>
    </div>
  )
}
