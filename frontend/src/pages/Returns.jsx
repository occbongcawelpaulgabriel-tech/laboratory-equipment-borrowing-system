import { useState } from 'react'
import { api, fmt } from '../api.js'
import { useLoad, Msg, Empty } from './ui.jsx'

export default function Returns() {
  const active = useLoad(async () => {
    const [a, o] = await Promise.all([api.requests('approved'), api.requests('overdue')])
    return [...o.borrow_requests, ...a.borrow_requests]
  })
  const done = useLoad(() => api.returns())
  const [form, setForm] = useState({ borrow_request_id: '', condition_status: 'good', condition_remarks: '' })
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault(); setErr(''); setOk('')
    try {
      await api.addReturn({
        borrow_request_id: Number(form.borrow_request_id),
        condition_status: form.condition_status,
        condition_remarks: form.condition_remarks.trim() || null,
      })
      setOk('Return recorded.')
      setForm({ borrow_request_id: '', condition_status: 'good', condition_remarks: '' })
      active.reload(); done.reload()
    } catch (e2) { setErr(e2.message) }
  }

  const loans = active.data || []
  const rows = done.data?.returns || []

  return (
    <section>
      <h2>Return processing</h2>
      <Msg error={active.error || done.error || err} ok={ok} />
      <form className="card form" onSubmit={submit}>
        <h3>Record a return</h3>
        <label>Borrowed item
          <select value={form.borrow_request_id} onChange={set('borrow_request_id')} required>
            <option value="">Choose…</option>
            {loans.map((r) => <option key={r.id} value={r.id}>#{r.id} · {r.equipment_name} · {r.username}{r.status === 'overdue' ? ' (OVERDUE)' : ''}</option>)}
          </select>
        </label>
        <label>Condition on return
          <select value={form.condition_status} onChange={set('condition_status')}>
            <option>good</option><option>under repair</option>
          </select>
        </label>
        <label>Condition remarks
          <textarea rows={3} value={form.condition_remarks} onChange={set('condition_remarks')} placeholder="e.g. cracked lens cap, missing cable" />
        </label>
        <button disabled={loans.length === 0}>Record return</button>
        {loans.length === 0 && <p className="muted">No items are currently out.</p>}
      </form>

      <h3>Return records</h3>
      {rows.length === 0 ? <Empty>No returns recorded yet.</Empty> : (
        <div className="scroll">
          <table>
            <thead><tr><th>Request</th><th>Item</th><th>Returned</th><th>Remarks</th><th>Processed by</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td data-l="Request">#{r.borrow_request_id}</td>
                  <td data-l="Item">{r.equipment_name}</td>
                  <td data-l="Returned">{fmt(r.return_date)}</td>
                  <td data-l="Remarks">{r.condition_remarks || '—'}</td>
                  <td data-l="Processed by">{r.processed_by_username}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
