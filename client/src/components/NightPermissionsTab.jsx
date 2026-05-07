import { useEffect, useState, useCallback } from 'react'
import { nightPermissionsApi, societiesApi, eventsApi } from '../api/index'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card'
import { Button } from './ui/button'
import { Plus, ChevronDown, ChevronUp, Check, X } from 'lucide-react'

const STATUS_COLORS = {
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  pending_l1: 'bg-amber-100 text-amber-700',
  pending_l2: 'bg-orange-100 text-orange-700',
  completed: 'bg-blue-100 text-blue-700',
}

function StatusBadge({ status }) {
  return (
    <span className={`text-xs font-sans px-2 py-1 rounded-full font-semibold ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-600'}`}>
      {status?.replace(/_/g, ' ')}
    </span>
  )
}

function PermissionCard({ perm, user, onRefresh }) {
  const [expanded, setExpanded] = useState(false)
  const [approvals, setApprovals] = useState([])
  const [loading, setLoading] = useState(false)
  const [comment, setComment] = useState('')

  const canApprove =
    (user.role === 'faculty_advisor' && perm.current_status === 'pending_l1') ||
    (user.role === 'office_bearer' && perm.current_status === 'pending_l2')

  const approvalLevel = { pending_l1: 1, pending_l2: 2 }[perm.current_status]

  const loadApprovals = async () => {
    if (!expanded) {
      try {
        const res = await nightPermissionsApi.getApprovals(perm.permission_id)
        setApprovals(res.data)
      } catch (e) { console.error(e) }
    }
    setExpanded(v => !v)
  }

  const handleAction = async (approvalStatus) => {
    setLoading(true)
    try {
      await nightPermissionsApi.approve(perm.permission_id, { approvalStatus, approvalLevel, comments: comment })
      setComment('')
      onRefresh()
    } catch (e) { alert(e.response?.data?.error || 'Action failed') }
    finally { setLoading(false) }
  }

  return (
    <Card className="hover:border-accent/40 transition-colors">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">{perm.society_name}</CardTitle>
            <CardDescription className="font-sans text-xs">
              {perm.permission_date} · {perm.start_time} – {perm.end_time}
            </CardDescription>
          </div>
          <StatusBadge status={perm.current_status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-2 text-xs font-sans text-inkMuted">
          <span>Requested by: {perm.requested_by_name}</span>
          <span>Members: {perm.number_of_members}</span>
          <span className="col-span-2">Purpose: {perm.purpose}</span>
        </div>

        {canApprove && (
          <div className="border-t border-line pt-3 space-y-2">
            <textarea
              className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-sans resize-none"
              rows={2}
              placeholder="Optional comment..."
              value={comment}
              onChange={e => setComment(e.target.value)}
            />
            <div className="flex gap-2">
              <Button size="sm" className="flex-1" id={`btn-approve-perm-${perm.permission_id}`} onClick={() => handleAction('approved')} disabled={loading}>
                <Check className="w-3 h-3 mr-1" /> Approve
              </Button>
              <Button size="sm" variant="secondary" className="flex-1" id={`btn-reject-perm-${perm.permission_id}`} onClick={() => handleAction('rejected')} disabled={loading}>
                <X className="w-3 h-3 mr-1" /> Reject
              </Button>
            </div>
          </div>
        )}

        <button onClick={loadApprovals} className="flex items-center gap-1 text-xs font-sans text-inkMuted hover:text-ink transition-colors">
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          Approval Trail
        </button>
        {expanded && (
          <div className="space-y-2 border-t border-line pt-2">
            {approvals.map(a => (
              <div key={a.approval_id} className="flex items-center justify-between text-xs font-sans">
                <div>
                  <span className="font-semibold">L{a.approval_level}</span>
                  <span className="text-inkMuted ml-2">{a.approver_role}</span>
                  {a.approver_name && <span className="text-inkMuted ml-2">· {a.approver_name}</span>}
                  {a.comments && <p className="text-inkMuted italic mt-0.5">{a.comments}</p>}
                </div>
                <StatusBadge status={a.approval_status} />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function SubmitPermissionForm({ user, societies, events, onDone }) {
  const [form, setForm] = useState({
    societyId: user.societyId || '',
    eventId: '',
    permissionDate: '',
    startTime: '20:00',
    endTime: '23:59',
    numberOfMembers: '',
    purpose: '',
  })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await nightPermissionsApi.submit({ ...form, numberOfMembers: Number(form.numberOfMembers) })
      onDone()
    } catch (err) { alert(err.response?.data?.error || 'Submission failed') }
    finally { setLoading(false) }
  }

  const field = (label, id, children) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold font-sans text-inkMuted uppercase tracking-wide" htmlFor={id}>{label}</label>
      {children}
    </div>
  )
  const input = (id, props) => (
    <input id={id} className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans focus:outline-none focus:border-accent" {...props} />
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {field('Society', 'np-society',
          <select id="np-society" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.societyId} onChange={e => set('societyId', e.target.value)} required>
            <option value="">Select society</option>
            {societies.map(s => <option key={s.society_id} value={s.society_id}>{s.name}</option>)}
          </select>
        )}
        {field('Related Event (optional)', 'np-event',
          <select id="np-event" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.eventId} onChange={e => set('eventId', e.target.value)}>
            <option value="">None</option>
            {events.map(e => <option key={e.event_id} value={e.event_id}>{e.event_name}</option>)}
          </select>
        )}
        {field('Date', 'np-date', input('np-date', { type: 'date', value: form.permissionDate, onChange: e => set('permissionDate', e.target.value), required: true }))}
        {field('Start Time', 'np-start', input('np-start', { type: 'time', value: form.startTime, onChange: e => set('startTime', e.target.value), required: true }))}
        {field('End Time', 'np-end', input('np-end', { type: 'time', value: form.endTime, onChange: e => set('endTime', e.target.value), required: true }))}
        {field('Number of Members', 'np-members', input('np-members', { type: 'number', min: 1, value: form.numberOfMembers, onChange: e => set('numberOfMembers', e.target.value), required: true }))}
      </div>
      {field('Purpose', 'np-purpose',
        <textarea id="np-purpose" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans resize-none" rows={3} value={form.purpose} onChange={e => set('purpose', e.target.value)} required placeholder="Describe why extended hours are needed..." />
      )}
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        <Button type="submit" disabled={loading} id="btn-submit-permission">{loading ? 'Submitting…' : 'Submit Request'}</Button>
      </div>
    </form>
  )
}

export default function NightPermissionsTab({ user }) {
  const [permissions, setPermissions] = useState([])
  const [societies, setSocieties] = useState([])
  const [events, setEvents] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [filterStatus, setFilterStatus] = useState('')

  const load = useCallback(async () => {
    try {
      const params = filterStatus ? { status: filterStatus } : {}
      const [p, s, e] = await Promise.all([
        nightPermissionsApi.list(params),
        societiesApi.list(),
        eventsApi.list({}),
      ])
      setPermissions(p.data)
      setSocieties(s.data)
      setEvents(e.data)
    } catch (err) { console.error(err) }
  }, [filterStatus])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Night Permission Requests</h2>
          <p className="text-sm font-sans text-inkMuted">Request and manage extended working hours.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans"
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            id="filter-perm-status"
          >
            <option value="">All statuses</option>
            {['pending_l1','pending_l2','approved','rejected','completed'].map(s => (
              <option key={s} value={s}>{s.replace(/_/g,' ')}</option>
            ))}
          </select>
          <Button id="btn-new-permission" onClick={() => setShowForm(v => !v)}>
            <Plus className="w-4 h-4 mr-1" /> New Request
          </Button>
        </div>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>Request Night Permission</CardTitle></CardHeader>
          <CardContent>
            <SubmitPermissionForm user={user} societies={societies} events={events} onDone={() => { setShowForm(false); load() }} />
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {permissions.length === 0 && <p className="text-sm font-sans text-inkMuted col-span-2 text-center py-12">No requests found.</p>}
        {permissions.map(p => (
          <PermissionCard key={p.permission_id} perm={p} user={user} onRefresh={load} />
        ))}
      </div>
    </div>
  )
}
