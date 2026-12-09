import { api } from '../api.js'
import { useLoad, Badge, Msg, Empty } from './ui.jsx'

export default function Dashboard({ user }) {
  const eq = useLoad(() => api.equipment())
  // Admin cannot read borrow requests (PHP forbids it), so only student/custodian load them.
  const rq = useLoad(() => (user.role === 'admin' ? Promise.resolve({ borrow_requests: [] }) : api.requests()), [user.role])

  const equipment = eq.data?.equipment || []
  const requests = rq.data?.borrow_requests || []
  const repair = equipment.filter((e) => e.condition_status === 'under repair')
  const out = equipment.filter((e) => e.availability_status === 'borrowed')

  const counts = {}
  requests.filter((r) => ['approved', 'returned', 'overdue'].includes(r.status))
    .forEach((r) => { counts[r.equipment_name] = (counts[r.equipment_name] || 0) + 1 })
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const max = top[0]?.[1] || 1
  const overdue = requests.filter((r) => r.status === 'overdue').length
  const pending = requests.filter((r) => r.status === 'pending').length

  return (
    <section>
      <h2>Dashboard</h2>
      <Msg error={eq.error || rq.error} />
      <div className="stats">
        <div className="stat"><b>{equipment.length}</b><span>Total items</span></div>
        <div className="stat"><b>{out.length}</b><span>Borrowed now</span></div>
        <div className="stat"><b>{repair.length}</b><span>Under repair</span></div>
        {user.role === 'custodian' && <div className="stat"><b>{pending}</b><span>Pending requests</span></div>}
        {user.role !== 'admin' && <div className="stat"><b>{overdue}</b><span>{user.role === 'student' ? 'Your overdue' : 'Overdue'}</span></div>}
      </div>

      <div className="grid2">
        <div className="card">
          <h3>Most borrowed items</h3>
          {user.role === 'admin' ? <Empty>Borrow records are visible to students and the custodian only.</Empty>
            : top.length === 0 ? <Empty>No borrow history yet.</Empty>
            : top.map(([name, n]) => (
              <div className="hbar" key={name}>
                <span>{name}</span>
                <div><i style={{ width: `${(n / max) * 100}%` }} /></div>
                <b>{n}</b>
              </div>))}
        </div>
        <div className="card">
          <h3>Items under repair</h3>
          {repair.length === 0 ? <Empty>No items under repair.</Empty>
            : <ul className="plain">{repair.map((e) => <li key={e.id}>{e.name} <small className="muted">({e.category})</small> <Badge v="under repair" /></li>)}</ul>}
        </div>
      </div>
    </section>
  )
}
