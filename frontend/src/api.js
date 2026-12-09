// One place for every call to the PHP API. Same relative paths work in dev (Vite proxy) and live.
async function call(path, method = 'GET', body) {
  const res = await fetch(`/api/${path}`, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  let data = {}
  try { data = await res.json() } catch { /* empty body */ }
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`)
    err.status = res.status
    throw err
  }
  return data
}

export const api = {
  me: () => call('auth.php'),
  login: (username, password) => call('auth.php', 'POST', { username, password }),
  register: (username, password) => call('auth.php', 'POST', { register: true, username, password }),
  logout: () => call('auth.php', 'DELETE'),

  equipment: () => call('equipment.php'),
  addEquipment: (b) => call('equipment.php', 'POST', b),
  editEquipment: (id, b) => call(`equipment.php?id=${id}`, 'PUT', b),
  delEquipment: (id) => call(`equipment.php?id=${id}`, 'DELETE'),

  requests: (status) => call('requests.php' + (status ? `?status=${status}` : '')),
  addRequest: (b) => call('requests.php', 'POST', b),
  decide: (id, status) => call(`requests.php?id=${id}`, 'PUT', { status }),

  returns: () => call('returns.php'),
  addReturn: (b) => call('returns.php', 'POST', b),

  users: () => call('users.php'),
  addUser: (b) => call('users.php', 'POST', b),
  editUser: (id, b) => call(`users.php?id=${id}`, 'PUT', b),
  delUser: (id) => call(`users.php?id=${id}`, 'DELETE'),
}

// "2026-12-06T09:30" (datetime-local) -> "2026-12-06 09:30:00"
export const toSql = (v) => (v ? v.replace('T', ' ') + (v.length === 16 ? ':00' : '') : '')
export const fmt = (s) => (s ? s.slice(0, 16).replace('T', ' ') : '')
