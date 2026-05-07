import { useEffect, useState } from 'react'
import { membersApi, societiesApi } from '../api/index'
import { createUserByAdmin } from '../api/auth'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card'
import { Button } from './ui/button'
import { Shield, BookOpen, RefreshCw } from 'lucide-react'

const ROLE_COLORS = {
  admin: 'bg-red-100 text-red-700',
  faculty_advisor: 'bg-blue-100 text-blue-700',
  office_bearer: 'bg-purple-100 text-purple-700',
  member: 'bg-gray-100 text-gray-600',
}

function AssignPositionForm({ members, positions, societies, onDone }) {
  const [form, setForm] = useState({ memberId: '', positionId: '', societyId: '' })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))
  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await membersApi.assignPosition(form)
      onDone()
    } catch (err) { alert(err.response?.data?.error || 'Failed') }
    finally { setLoading(false) }
  }
  const f = (label, id, ch) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold font-sans text-inkMuted uppercase tracking-wide" htmlFor={id}>{label}</label>
      {ch}
    </div>
  )
  const sel = (id, val, opts, onChange) => (
    <select id={id} className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={val} onChange={onChange} required>
      <option value="">Select...</option>
      {opts}
    </select>
  )
  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {f('Member', 'ap-member', sel('ap-member', form.memberId, members.map(m => <option key={m.member_id} value={m.member_id}>{m.name} ({m.enrollment_number})</option>), e => set('memberId', e.target.value)))}
      {f('Position', 'ap-position', sel('ap-position', form.positionId, positions.map(p => <option key={p.position_id} value={p.position_id}>{p.position_name} (L{p.authority_level})</option>), e => set('positionId', e.target.value)))}
      {f('Society', 'ap-society', sel('ap-society', form.societyId, societies.map(s => <option key={s.society_id} value={s.society_id}>{s.name}</option>), e => set('societyId', e.target.value)))}
      <div className="col-span-full flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        <Button type="submit" disabled={loading} id="btn-assign-position">{loading ? 'Assigning…' : 'Assign Position'}</Button>
      </div>
    </form>
  )
}

function CreateUserForm({ societies, onDone }) {
  const [form, setForm] = useState({
    enrollmentNumber: '',
    name: '',
    email: '',
    phone: '',
    department: '',
    year: '',
    password: '',
    role: 'member',
    societyId: '',
  })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        ...form,
        year: Number(form.year),
        societyId: form.societyId ? Number(form.societyId) : null,
      }
      await createUserByAdmin(payload)
      onDone()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create user')
    } finally {
      setLoading(false)
    }
  }

  const f = (label, id, ch) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold font-sans text-inkMuted uppercase tracking-wide" htmlFor={id}>{label}</label>
      {ch}
    </div>
  )

  const input = (id, props) => (
    <input id={id} className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" {...props} />
  )

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {f('Enrollment No.', 'cu-enr', input('cu-enr', { value: form.enrollmentNumber, onChange: (e) => set('enrollmentNumber', e.target.value), required: true }))}
      {f('Name', 'cu-name', input('cu-name', { value: form.name, onChange: (e) => set('name', e.target.value), required: true }))}
      {f('Email', 'cu-email', input('cu-email', { type: 'email', value: form.email, onChange: (e) => set('email', e.target.value), required: true }))}
      {f('Phone', 'cu-phone', input('cu-phone', { value: form.phone, onChange: (e) => set('phone', e.target.value) }))}
      {f('Department', 'cu-dept', input('cu-dept', { value: form.department, onChange: (e) => set('department', e.target.value), required: true }))}
      {f('Year', 'cu-year', input('cu-year', { type: 'number', min: 1, max: 5, value: form.year, onChange: (e) => set('year', e.target.value), required: true }))}
      {f('Password', 'cu-pass', input('cu-pass', { type: 'password', value: form.password, onChange: (e) => set('password', e.target.value), minLength: 8, required: true }))}
      {f('Role', 'cu-role',
        <select id="cu-role" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.role} onChange={(e) => set('role', e.target.value)}>
          {['member', 'office_bearer', 'faculty_advisor', 'admin'].map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
      )}
      {f('Society', 'cu-society',
        <select id="cu-society" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.societyId} onChange={(e) => set('societyId', e.target.value)} required={form.role !== 'admin'}>
          <option value="">{form.role === 'admin' ? 'Optional for admin' : 'Select society'}</option>
          {societies.map((s) => <option key={s.society_id} value={s.society_id}>{s.name}</option>)}
        </select>
      )}

      <div className="col-span-full flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        <Button type="submit" disabled={loading} id="btn-create-user-admin">{loading ? 'Creating…' : 'Create User'}</Button>
      </div>
    </form>
  )
}

function AuditLogTable({ logs }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs font-sans">
        <thead>
          <tr className="border-b border-line text-inkMuted">
            <th className="text-left py-2 px-3">Table</th>
            <th className="text-left py-2 px-3">Op</th>
            <th className="text-left py-2 px-3">Record</th>
            <th className="text-left py-2 px-3">By</th>
            <th className="text-left py-2 px-3">When</th>
          </tr>
        </thead>
        <tbody>
          {logs.map(l => (
            <tr key={l.log_id} className="border-b border-line/50 hover:bg-accentSoft/30 transition-colors">
              <td className="py-2 px-3 font-semibold">{l.table_name}</td>
              <td className="py-2 px-3">
                <span className={`px-2 py-0.5 rounded-full font-semibold ${l.operation === 'INSERT' ? 'bg-emerald-100 text-emerald-700' : l.operation === 'DELETE' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                  {l.operation}
                </span>
              </td>
              <td className="py-2 px-3 text-inkMuted">#{l.record_id}</td>
              <td className="py-2 px-3 text-inkMuted">{l.changed_by}</td>
              <td className="py-2 px-3 text-inkMuted">{l.changed_at?.slice(0, 16)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {logs.length === 0 && <p className="text-center py-8 text-inkMuted">No audit records.</p>}
    </div>
  )
}

export default function MembersTab({ user }) {
  const [members, setMembers] = useState([])
  const [positions, setPositions] = useState([])
  const [societies, setSocieties] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [showAssign, setShowAssign] = useState(false)
  const [showCreateUser, setShowCreateUser] = useState(false)
  const [showAudit, setShowAudit] = useState(false)
  const [batchResult, setBatchResult] = useState(null)

  const isAdmin = user.role === 'admin'

  const load = async () => {
    try {
      const [m, p, s] = await Promise.all([membersApi.list(), membersApi.listPositions(), societiesApi.list()])
      setMembers(m.data)
      setPositions(p.data)
      setSocieties(s.data)
    } catch (err) { console.error(err) }
  }

  const loadAudit = async () => {
    try {
      const res = await membersApi.auditLog({ tableName: 'Member_Position' })
      setAuditLogs(res.data)
    } catch (err) { console.error(err) }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  const handleBatch = async () => {
    try {
      const res = await membersApi.batchComplete()
      setBatchResult(res.data.completed)
    } catch { alert('Batch failed') }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Members & Positions</h2>
          <p className="text-sm font-sans text-inkMuted">Manage society members, roles and position hierarchy.</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2 flex-wrap">
            <Button variant="secondary" size="sm" id="btn-toggle-assign" onClick={() => setShowAssign(v => !v)}>
              <Shield className="w-4 h-4 mr-1" /> Assign Position
            </Button>
            <Button variant="secondary" size="sm" id="btn-toggle-create-user" onClick={() => setShowCreateUser(v => !v)}>
              <Shield className="w-4 h-4 mr-1" /> Create User
            </Button>
            <Button variant="ghost" size="sm" id="btn-toggle-audit" onClick={() => { setShowAudit(v => !v); if (!showAudit) loadAudit() }}>
              <BookOpen className="w-4 h-4 mr-1" /> Audit Log
            </Button>
            <Button variant="ghost" size="sm" id="btn-batch-complete" onClick={handleBatch}>
              <RefreshCw className="w-4 h-4 mr-1" /> Batch Complete Expired
            </Button>
          </div>
        )}
      </div>

      {batchResult !== null && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm font-sans text-emerald-700">
          ✓ Batch completed: {batchResult} expired night permissions marked as completed.
        </div>
      )}

      {showAssign && (
        <Card>
          <CardHeader><CardTitle>Assign Position to Member</CardTitle><CardDescription className="font-sans text-xs">Ends any current position in the society (audit triggers fire).</CardDescription></CardHeader>
          <CardContent>
            <AssignPositionForm members={members} positions={positions} societies={societies} onDone={() => { setShowAssign(false); load() }} />
          </CardContent>
        </Card>
      )}

      {showCreateUser && (
        <Card>
          <CardHeader>
            <CardTitle>Create User (Admin)</CardTitle>
            <CardDescription className="font-sans text-xs">Create a new user and optionally link to a society based on role.</CardDescription>
          </CardHeader>
          <CardContent>
            <CreateUserForm societies={societies} onDone={() => { setShowCreateUser(false); load() }} />
          </CardContent>
        </Card>
      )}

      {showAudit && (
        <Card>
          <CardHeader><CardTitle>Audit Log — Member Positions</CardTitle><CardDescription className="font-sans text-xs">All INSERT/UPDATE/DELETE on Member_Position table, tracked by triggers.</CardDescription></CardHeader>
          <CardContent><AuditLogTable logs={auditLogs} /></CardContent>
        </Card>
      )}

      {/* Positions legend */}
      {positions.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Position Hierarchy</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {positions.map(p => (
                <div key={p.position_id} className="flex items-center gap-2 bg-accentSoft/50 rounded-xl px-3 py-1.5">
                  <span className="text-xs font-bold text-accent">L{p.authority_level}</span>
                  <span className="text-xs font-sans font-semibold">{p.position_name}</span>
                  <span className="text-xs font-sans text-inkMuted">({p.approval_privilege})</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Member list */}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {members.length === 0 && <p className="text-sm font-sans text-inkMuted col-span-3 text-center py-12">No members found.</p>}
        {members.map(m => (
          <Card key={m.member_id} className="hover:border-accent/40 transition-colors">
            <CardHeader className="pb-1">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-accentSoft flex items-center justify-center text-xs font-bold text-accent">
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <CardTitle className="text-sm">{m.name}</CardTitle>
                    <CardDescription className="font-sans text-xs">{m.enrollment_number}</CardDescription>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-sans font-semibold ${ROLE_COLORS[m.role] || 'bg-gray-100'}`}>{m.role?.replace('_', ' ')}</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-xs font-sans text-inkMuted space-y-0.5">
                <p>{m.department} · Year {m.year}</p>
                <p>{m.email}</p>
                {m.society_name && <p>Society: {m.society_name}</p>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
