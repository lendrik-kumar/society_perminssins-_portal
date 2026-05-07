import { useEffect, useState, useCallback } from 'react'
import { eventsApi, societiesApi, resourcesApi } from '../api/index'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card'
import { Button } from './ui/button'
import { Plus, ChevronDown, ChevronUp, Check, X } from 'lucide-react'

const STATUS_COLORS = {
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  pending_l1: 'bg-amber-100 text-amber-700',
  pending_l2: 'bg-orange-100 text-orange-700',
  draft: 'bg-gray-100 text-gray-600',
  cancelled: 'bg-gray-100 text-gray-500',
}

function ApprovalBadge({ status }) {
  return (
    <span className={`text-xs font-sans px-2 py-1 rounded-full font-semibold ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-600'}`}>
      {status?.replace(/_/g, ' ')}
    </span>
  )
}

function EventCard({ event, user, onRefresh }) {
  const [expanded, setExpanded] = useState(false)
  const [approvals, setApprovals] = useState([])
  const [loading, setLoading] = useState(false)
  const [comment, setComment] = useState('')

  const canApprove =
    (user.role === 'faculty_advisor' && event.current_status === 'pending_l1') ||
    (user.role === 'office_bearer' && event.current_status === 'pending_l2')

  const approvalLevel = { pending_l1: 1, pending_l2: 2 }[event.current_status]

  const loadApprovals = async () => {
    if (!expanded) {
      try {
        const res = await eventsApi.getApprovals(event.event_id)
        setApprovals(res.data)
      } catch (e) { console.error(e) }
    }
    setExpanded(v => !v)
  }

  const handleApprove = async (approvalStatus) => {
    setLoading(true)
    try {
      await eventsApi.approve(event.event_id, { approvalStatus, approvalLevel, comments: comment })
      setComment('')
      onRefresh()
    } catch (e) { alert(e.response?.data?.error || 'Action failed') }
    finally { setLoading(false) }
  }

  return (
    <Card className="overflow-hidden hover:border-accent/40 transition-colors">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">{event.event_name}</CardTitle>
            <CardDescription className="font-sans text-xs">
              {event.society_name} · {event.event_type?.replace('_', ' ')} · {event.event_date}
            </CardDescription>
          </div>
          <ApprovalBadge status={event.current_status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-2 text-xs font-sans text-inkMuted">
          <span>Venue: {event.venue_name || 'TBD'}</span>
          <span>Participants: {event.expected_participants}</span>
          <span>Time: {event.start_time} – {event.end_time}</span>
          <span>Budget: ₹{event.budget_estimate?.toLocaleString()}</span>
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
              <Button size="sm" className="flex-1" id={`btn-approve-event-${event.event_id}`} onClick={() => handleApprove('approved')} disabled={loading}>
                <Check className="w-3 h-3 mr-1" /> Approve
              </Button>
              <Button size="sm" variant="secondary" className="flex-1" id={`btn-reject-event-${event.event_id}`} onClick={() => handleApprove('rejected')} disabled={loading}>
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
                <ApprovalBadge status={a.approval_status} />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function SubmitEventForm({ user, societies, venues, onDone }) {
  const [form, setForm] = useState({
    societyId: user.societyId || '',
    eventName: '',
    description: '',
    eventType: 'technical',
    eventDate: '',
    startTime: '09:00',
    endTime: '17:00',
    venueId: '',
    expectedParticipants: '',
    budgetEstimate: '',
  })
  const [loading, setLoading] = useState(false)

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await eventsApi.submit({ ...form, expectedParticipants: Number(form.expectedParticipants), budgetEstimate: Number(form.budgetEstimate) })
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
        {field('Society', 'f-society',
          <select id="f-society" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.societyId} onChange={e => set('societyId', e.target.value)} required>
            <option value="">Select society</option>
            {societies.map(s => <option key={s.society_id} value={s.society_id}>{s.name}</option>)}
          </select>
        )}
        {field('Event Type', 'f-type',
          <select id="f-type" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.eventType} onChange={e => set('eventType', e.target.value)}>
            {['technical','non_technical','cultural','workshop','competition','seminar'].map(t => <option key={t} value={t}>{t.replace('_',' ')}</option>)}
          </select>
        )}
        {field('Event Name', 'f-name', input('f-name', { value: form.eventName, onChange: e => set('eventName', e.target.value), required: true, placeholder: 'e.g. Hackathon 2025' }))}
        {field('Venue', 'f-venue',
          <select id="f-venue" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.venueId} onChange={e => set('venueId', e.target.value)}>
            <option value="">TBD</option>
            {venues.map(v => <option key={v.venue_id} value={v.venue_id}>{v.venue_name} (cap: {v.capacity})</option>)}
          </select>
        )}
        {field('Date', 'f-date', input('f-date', { type: 'date', value: form.eventDate, onChange: e => set('eventDate', e.target.value), required: true }))}
        {field('Start Time', 'f-start', input('f-start', { type: 'time', value: form.startTime, onChange: e => set('startTime', e.target.value), required: true }))}
        {field('End Time', 'f-end', input('f-end', { type: 'time', value: form.endTime, onChange: e => set('endTime', e.target.value), required: true }))}
        {field('Expected Participants', 'f-pax', input('f-pax', { type: 'number', min: 1, value: form.expectedParticipants, onChange: e => set('expectedParticipants', e.target.value), required: true }))}
        {field('Budget Estimate (₹)', 'f-budget', input('f-budget', { type: 'number', min: 0, value: form.budgetEstimate, onChange: e => set('budgetEstimate', e.target.value) }))}
      </div>
      {field('Description', 'f-desc',
        <textarea id="f-desc" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans resize-none" rows={3} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Brief event description..." />
      )}
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        <Button type="submit" disabled={loading} id="btn-submit-event">{loading ? 'Submitting…' : 'Submit Proposal'}</Button>
      </div>
    </form>
  )
}

export default function EventsTab({ user }) {
  const [events, setEvents] = useState([])
  const [societies, setSocieties] = useState([])
  const [venues, setVenues] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [filterStatus, setFilterStatus] = useState('')

  const load = useCallback(async () => {
    try {
      const params = filterStatus ? { status: filterStatus } : {}
      const [e, s, v] = await Promise.all([
        eventsApi.list(params),
        societiesApi.list(),
        resourcesApi.listVenues(),
      ])
      setEvents(e.data)
      setSocieties(s.data)
      setVenues(v.data)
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
          <h2 className="text-xl font-semibold">Event Proposals</h2>
          <p className="text-sm font-sans text-inkMuted">Submit and track event approval workflows.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans"
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            id="filter-event-status"
          >
            <option value="">All statuses</option>
            {['pending_l1','pending_l2','approved','rejected','cancelled'].map(s => (
              <option key={s} value={s}>{s.replace(/_/g,' ')}</option>
            ))}
          </select>
          <Button id="btn-new-event" onClick={() => setShowForm(v => !v)}>
            <Plus className="w-4 h-4 mr-1" /> New Event
          </Button>
        </div>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>Submit Event Proposal</CardTitle></CardHeader>
          <CardContent>
            <SubmitEventForm user={user} societies={societies} venues={venues} onDone={() => { setShowForm(false); load() }} />
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {events.length === 0 && <p className="text-sm font-sans text-inkMuted col-span-2 text-center py-12">No events found.</p>}
        {events.map(event => (
          <EventCard key={event.event_id} event={event} user={user} onRefresh={load} />
        ))}
      </div>
    </div>
  )
}
