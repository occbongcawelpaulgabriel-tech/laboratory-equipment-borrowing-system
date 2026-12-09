import { useCallback, useEffect, useState } from 'react'

const Eye = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
  </svg>
)
const EyeSlash = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18.5 18.5 0 0 1 4.1-5.1M9.9 5.2A9.6 9.6 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2" />
    <path d="M2 2l20 20" />
  </svg>
)

// Password input with a show/hide (eye / eye-slash) button.
export function PasswordInput({ value, onChange, ...rest }) {
  const [show, setShow] = useState(false)
  return (
    <div className="pw">
      <input type={show ? 'text' : 'password'} value={value} onChange={onChange} {...rest} />
      <button type="button" className="eye" onClick={() => setShow(!show)}
        aria-label={show ? 'Hide password' : 'Show password'} title={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeSlash /> : <Eye />}
      </button>
    </div>
  )
}

export function Badge({ v }) {
  const cls = { good: 'ok', available: 'ok', approved: 'ok', returned: 'ok', pending: 'warn', borrowed: 'warn',
    'under repair': 'bad', rejected: 'bad', overdue: 'bad' }[v] || ''
  return <span className={`badge ${cls}`}>{v}</span>
}

// Loads data with a loading + error state; reload() refetches.
export function useLoad(fn, deps = []) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const reload = useCallback(() => {
    setError('')
    return fn().then(setData).catch((e) => setError(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { reload() }, [reload])
  return { data, error, reload }
}

export function Msg({ error, ok }) {
  return <>{error && <p className="err">{error}</p>}{ok && <p className="good">{ok}</p>}</>
}

export function Empty({ children = 'Nothing here yet.' }) {
  return <p className="muted">{children}</p>
}
