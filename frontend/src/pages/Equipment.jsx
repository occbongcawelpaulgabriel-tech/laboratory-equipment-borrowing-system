import { useState } from 'react'
import { api } from '../api.js'
import { useLoad, Badge, Msg, Empty } from './ui.jsx'

const blank = { name: '', category: '', condition_status: 'good', availability_status: 'available' }

export default function Equipment({ user }) {
  const { data, error, reload } = useLoad(() => api.equipment())
  const [form, setForm] = useState(blank)
  const [editId, setEditId] = useState(null)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const isAdmin = user.role === 'admin'
  const items = data?.equipment || []

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function save(e) {
    e.preventDefault(); setErr(''); setOk('')
    try {
      if (editId) await api.editEquipment(editId, form)
      else await api.addEquipment({ name: form.name, category: form.category, condition_status: form.condition_status })
      setOk(editId ? 'Equipment updated.' : 'Equipment added.')
      setForm(blank); setEditId(null); reload()
    } catch (e2) { setErr(e2.message) }
  }

  function startEdit(it) {
    setEditId(it.id); setOk(''); setErr('')
    setForm({ name: it.name, category: it.category, condition_status: it.condition_status, availability_status: it.availability_status })
  }

  async function remove(it) {
    if (!confirm(`Delete "${it.name}"?`)) return
    setErr(''); setOk('')
    try { await api.delEquipment(it.id); setOk('Equipment deleted.'); reload() }
    catch (e2) { setErr(e2.message) }
  }

  return (
    <section>
      <h2>Equipment inventory</h2>
      <Msg error={error || err} ok={ok} />

      {isAdmin && (
        <form className="card form" onSubmit={save}>
          <h3>{editId ? 'Edit equipment' : 'Add equipment'}</h3>
          <label>Name<input value={form.name} onChange={set('name')} maxLength={100} required /></label>
          <label>Category<input value={form.category} onChange={set('category')} maxLength={50} required /></label>
          <label>Condition
            <select value={form.condition_status} onChange={set('condition_status')}>
              <option>good</option><option>under repair</option>
            </select>
          </label>
          {editId && (
            <label>Availability
              <select value={form.availability_status} onChange={set('availability_status')}>
                <option>available</option><option>borrowed</option>
              </select>
            </label>
          )}
          <div className="row">
            <button>{editId ? 'Save changes' : 'Add'}</button>
            {editId && <button type="button" className="ghost" onClick={() => { setEditId(null); setForm(blank) }}>Cancel</button>}
          </div>
        </form>
      )}

      {items.length === 0 ? <Empty>No equipment found.</Empty> : (
        <div className="scroll">
          <table>
            <thead><tr><th>Name</th><th>Category</th><th>Condition</th><th>Availability</th>{isAdmin && <th></th>}</tr></thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <td data-l="Name">{it.name}</td>
                  <td data-l="Category">{it.category}</td>
                  <td data-l="Condition"><Badge v={it.condition_status} /></td>
                  <td data-l="Availability"><Badge v={it.availability_status} /></td>
                  {isAdmin && <td className="acts">
                    <button className="sm" onClick={() => startEdit(it)}>Edit</button>
                    <button className="sm danger" onClick={() => remove(it)}>Delete</button>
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
