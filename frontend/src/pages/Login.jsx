import { useState } from 'react'
import { api } from '../api.js'
import { PasswordInput } from './ui.jsx'

export const Logo = () => (
  <span className="logo" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" /><path d="M7.5 15h9" />
    </svg>
  </span>
)

const DEMO = [
  ['Admin', 'admin', 'admin@123'],
  ['Custodian', 'custodian', 'custodian@123'],
  ['Student', '2024-1-06165', 'student@123'],
  ['Student', ' 2026-0001', 'student@1'],
]

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [signup, setSignup] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError(''); setBusy(true)
    if (signup && password !== confirm) { setError('Passwords do not match.'); setBusy(false); return }
    try {
      const r = signup ? await api.register(username.trim(), password) : await api.login(username.trim(), password)
      onLogin(r.user)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  return (
    <div className="auth-bg">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-head">
          <Logo />
          <h1>LabLend</h1>
          <p className="school">Opol Community College · Computer Lab</p>
          <p className="tagline">Laboratory Equipment Borrowing System</p>
        </div>

        <label>{signup ? 'Student ID' : 'Username'}
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="2024-1-06165" autoComplete="username" required />
        </label>
        <label>Password
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password"
            autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 6 : undefined} required />
        </label>
        {signup && (
          <label>Confirm password
            <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat your password" autoComplete="new-password" minLength={6} required />
          </label>
        )}
        {error && <p className="err">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button>

        <p className="switch">
          {signup ? 'Already registered?' : 'No account yet?'}{' '}
          <a href="#" onClick={(e) => { e.preventDefault(); setSignup(!signup); setError('') }}>{signup ? 'Sign in' : 'Sign up'}</a>
        </p>

        {!signup && (
          <div className="demo">
            <p className="demo-title">Demo accounts</p>
            {DEMO.map(([role, user, pass]) => (
              <div className="demo-row" key={role}>
                <span><code>{user}</code> / <code>{pass}</code></span>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  )
}
