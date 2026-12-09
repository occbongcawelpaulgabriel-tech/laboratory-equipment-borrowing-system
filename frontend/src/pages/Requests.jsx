import { useState } from 'react'
import { api, toSql, fmt } from '../api.js'
import { useLoad, Badge, Msg, Empty } from './ui.jsx'

function nowLocal(plusHours = 0) {
  const d = new Date(Date.now() + plusHours * 3600e3)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

export default function Requests({ user, historyOnly, status = 'all' }) {
  const isStudent = user.role === 'student'
  const list = useLoad(() => api.requests(status === 'all' ? '' : status), [status])
  const eq = useLoad(() => (isStudent ? api.equipment() : Promise.resolve({ equipment: [] })), [isStudent])
  const [form, setForm] = useState({ equipment_id: '', borrow_date: nowLocal(), due_date: nowLocal(24) })
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')

  const formOnly = isStudent && !historyOnly && status === 'all' // My Requests: just the request form
  const rows = list.data?.borrow_requests || []
  const items = eq.data?.equipment || []
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault(); setErr(''); setOk('')
    try {
      await api.addRequest({ equipment_id: Number(form.equipment_id), borrow_date: toSql(form.borrow_date), due_date: toSql(form.due_date) })
      setOk('Borrow request submitted.')
      setForm({ ...form, equipment_id: '' })
      list.reload(); eq.reload()
    } catch (e2) { setErr(e2.message); eq.reload() }
  }

  async function decide(id, status) {
    setErr(''); setOk('')
    try { await api.decide(id, status); setOk(`Request ${status}.`) }
    catch (e2) { setErr(e2.message) }
    list.reload()
  }

  return (
    <section>
      <h2>{status !== 'all' ? `${status} requests` : historyOnly ? 'My borrowing history' : isStudent ? 'My borrow requests' : 'Borrow requests'}</h2>
      <Msg error={list.error || err} ok={ok} />

      {formOnly && (
        <form className="card form" onSubmit={submit}>
          <h3>Request equipment</h3>
          <label>Item
            <select value={form.equipment_id} onChange={set('equipment_id')} required>
              <option value="">Choose…</option>
              {items.map((it) => {
                const ok2 = it.condition_status === 'good' && it.availability_status === 'available'
                return <option key={it.id} value={it.id} disabled={!ok2}>
                  {it.name}{ok2 ? '' : ` (${it.condition_status !== 'good' ? 'under repair' : 'borrowed'})`}
                </option>
              })}
            </select>
          </label>
          <label>Borrow date<input type="datetime-local" value={form.borrow_date} onChange={set('borrow_date')} required /></label>
          <label>Due date<input type="datetime-local" value={form.due_date} onChange={set('due_date')} required /></label>
          <button>Submit request</button>
        </form>
      )}


      {formOnly ? null : rows.length === 0 ? <Empty>No requests found.</Empty> : (
        <div className="scroll">
          <table>
            <thead><tr><th>#</th>{!isStudent && <th>Borrower</th>}<th>Item</th><th>Borrow</th><th>Due</th><th>Status</th>{!isStudent && <th></th>}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td data-l="#">{r.id}</td>
                  {!isStudent && <td data-l="Borrower">{r.username}</td>}
                  <td data-l="Item">{r.equipment_name}</td>
                  <td data-l="Borrow">{fmt(r.borrow_date)}</td>
                  <td data-l="Due">{fmt(r.due_date)}</td>
                  <td data-l="Status"><Badge v={r.status} /></td>
                  {!isStudent && <td className="acts">
                    {r.status === 'pending' && <>
                      <button className="sm" onClick={() => decide(r.id, 'approved')}>Approve</button>
                      <button className="sm danger" onClick={() => decide(r.id, 'rejected')}>Reject</button>
                    </>}
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
