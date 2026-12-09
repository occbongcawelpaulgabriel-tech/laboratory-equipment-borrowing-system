import { useState } from 'react'
import { api, fmt } from '../api.js'
import { useLoad, Msg, Empty, PasswordInput } from './ui.jsx'

const blank = { username: '', password: '', role: 'student' }

export default function Users({ user }) {
  const { data, error, reload } = useLoad(() => api.users())
  const [form, setForm] = useState(blank)
  const [editId, setEditId] = useState(null)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const rows = data?.users || []
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function save(e) {
    e.preventDefault(); setErr(''); setOk('')
    try {
      if (editId) {
        const body = { username: form.username, role: form.role }
        if (form.password) body.password = form.password // blank = keep the old password
        await api.editUser(editId, body)
      } else await api.addUser(form)
      setOk(editId ? 'User updated.' : 'User created.')
      setForm(blank); setEditId(null); reload()
    } catch (e2) { setErr(e2.message) }
  }

  async function remove(u) {
    if (!confirm(`Delete user "${u.username}"?`)) return
    setErr(''); setOk('')
    try { await api.delUser(u.id); setOk('User deleted.'); reload() }
    catch (e2) { setErr(e2.message) }
  }

  return (
    <section>
      <h2>User accounts</h2>
      <Msg error={error || err} ok={ok} />
      <form className="card form" onSubmit={save}>
        <h3>{editId ? 'Edit user' : 'Add user'}</h3>
        <label>Username<input value={form.username} onChange={set('username')} maxLength={50} required /></label>
        <label>Password{editId && <small className="muted"> (leave blank to keep)</small>}
          <PasswordInput value={form.password} onChange={set('password')} minLength={editId ? 0 : 6} required={!editId} autoComplete="new-password" />
        </label>
        <label>Role
          <select value={form.role} onChange={set('role')}>
            <option>student</option><option>custodian</option><option>admin</option>
          </select>
        </label>
        <div className="row">
          <button>{editId ? 'Save changes' : 'Add user'}</button>
          {editId && <button type="button" className="ghost" onClick={() => { setEditId(null); setForm(blank) }}>Cancel</button>}
        </div>
      </form>

      {rows.length === 0 ? <Empty /> : (
        <div className="scroll">
          <table>
            <thead><tr><th>Username</th><th>Role</th><th>Created</th><th></th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td data-l="Username">{u.username}</td>
                  <td data-l="Role">{u.role}</td>
                  <td data-l="Created">{fmt(u.created_at)}</td>
                  <td className="acts">
                    <button className="sm" onClick={() => { setEditId(u.id); setOk(''); setErr(''); setForm({ username: u.username, password: '', role: u.role }) }}>Edit</button>
                    {u.id !== user.id && <button className="sm danger" onClick={() => remove(u)}>Delete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
