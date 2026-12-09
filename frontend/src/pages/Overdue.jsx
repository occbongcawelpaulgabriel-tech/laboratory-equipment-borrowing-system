import { useState } from 'react'
import { api, fmt } from '../api.js'
import { useLoad, Badge, Msg, Empty } from './ui.jsx'

export default function Overdue() {
  const overdue = useLoad(() => api.requests('overdue'))
  const all = useLoad(() => api.requests())
  const [who, setWho] = useState('')

  const late = overdue.data?.borrow_requests || []
  const everyone = all.data?.borrow_requests || []
  const names = [...new Set(everyone.map((r) => r.username))].sort()
  const history = everyone.filter((r) => r.username === who)

  return (
    <section>
      <h2>Overdue list</h2>
      <Msg error={overdue.error || all.error} />
      {late.length === 0 ? <Empty>No overdue items. 🎉</Empty> : (
        <div className="scroll">
          <table>
            <thead><tr><th>Borrower</th><th>Item</th><th>Due</th><th>Status</th></tr></thead>
            <tbody>
              {late.map((r) => (
                <tr key={r.id}>
                  <td data-l="Borrower">{r.username}</td>
                  <td data-l="Item">{r.equipment_name}</td>
                  <td data-l="Due">{fmt(r.due_date)}</td>
                  <td data-l="Status"><Badge v={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Borrower history</h2>
      <label className="inline">Borrower
        <select value={who} onChange={(e) => setWho(e.target.value)}>
          <option value="">Choose…</option>
          {names.map((n) => <option key={n}>{n}</option>)}
        </select>
      </label>
      {who && (history.length === 0 ? <Empty /> : (
        <div className="scroll">
          <table>
            <thead><tr><th>Item</th><th>Borrow</th><th>Due</th><th>Status</th></tr></thead>
            <tbody>
              {history.map((r) => (
                <tr key={r.id}>
                  <td data-l="Item">{r.equipment_name}</td>
                  <td data-l="Borrow">{fmt(r.borrow_date)}</td>
                  <td data-l="Due">{fmt(r.due_date)}</td>
                  <td data-l="Status"><Badge v={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  )
}
