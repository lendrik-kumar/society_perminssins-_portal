import { useEffect, useState } from 'react'
import { resourcesApi, eventsApi } from '../api/index'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card'
import { Button } from './ui/button'
import { Plus, MapPin, Cpu } from 'lucide-react'

function SectionHeader({ title, sub, onAdd, addLabel, id }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        {sub && <p className="text-xs font-sans text-inkMuted">{sub}</p>}
      </div>
      {onAdd && <Button size="sm" onClick={onAdd} id={id}><Plus className="w-4 h-4 mr-1" />{addLabel}</Button>}
    </div>
  )
}

function AddVenueForm({ onDone }) {
  const [form, setForm] = useState({ venueName: '', location: '', capacity: '', facilities: '' })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))
  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await resourcesApi.createVenue({ ...form, capacity: Number(form.capacity) })
      onDone()
    } catch (err) { alert(err.response?.data?.error || 'Failed') }
    finally { setLoading(false) }
  }
  const inp = (id, props) => <input id={id} className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans focus:outline-none focus:border-accent" {...props} />
  const f = (label, id, ch) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold font-sans text-inkMuted uppercase tracking-wide" htmlFor={id}>{label}</label>
      {ch}
    </div>
  )
  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {f('Venue Name', 'v-name', inp('v-name', { value: form.venueName, onChange: e => set('venueName', e.target.value), required: true, placeholder: 'Main Auditorium' }))}
      {f('Location', 'v-loc', inp('v-loc', { value: form.location, onChange: e => set('location', e.target.value), required: true, placeholder: 'Block A' }))}
      {f('Capacity', 'v-cap', inp('v-cap', { type: 'number', min: 1, value: form.capacity, onChange: e => set('capacity', e.target.value), required: true }))}
      {f('Facilities', 'v-fac', inp('v-fac', { value: form.facilities, onChange: e => set('facilities', e.target.value), placeholder: 'Stage, Projector, AC' }))}
      <div className="col-span-full flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        <Button type="submit" disabled={loading} id="btn-add-venue">{loading ? 'Saving…' : 'Add Venue'}</Button>
      </div>
    </form>
  )
}

function AddResourceForm({ onDone }) {
  const [form, setForm] = useState({ resourceName: '', resourceType: 'equipment', quantityAvailable: '' })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))
  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await resourcesApi.createResource({ ...form, quantityAvailable: Number(form.quantityAvailable) })
      onDone()
    } catch (err) { alert(err.response?.data?.error || 'Failed') }
    finally { setLoading(false) }
  }
  const inp = (id, props) => <input id={id} className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans focus:outline-none focus:border-accent" {...props} />
  const f = (label, id, ch) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold font-sans text-inkMuted uppercase tracking-wide" htmlFor={id}>{label}</label>
      {ch}
    </div>
  )
  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {f('Resource Name', 'r-name', inp('r-name', { value: form.resourceName, onChange: e => set('resourceName', e.target.value), required: true, placeholder: 'Projector' }))}
      {f('Type', 'r-type',
        <select id="r-type" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.resourceType} onChange={e => set('resourceType', e.target.value)}>
          {['equipment','furniture','av','stationery','other'].map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      )}
      {f('Quantity', 'r-qty', inp('r-qty', { type: 'number', min: 0, value: form.quantityAvailable, onChange: e => set('quantityAvailable', e.target.value), required: true }))}
      <div className="col-span-full flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        <Button type="submit" disabled={loading} id="btn-add-resource">{loading ? 'Saving…' : 'Add Resource'}</Button>
      </div>
    </form>
  )
}

function AllocateResourceForm({ events, resources, onDone }) {
  const [form, setForm] = useState({ eventId: '', resourceId: '', quantityAllocated: '' })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))
  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await resourcesApi.allocate(form.eventId, { resourceId: Number(form.resourceId), quantityAllocated: Number(form.quantityAllocated) })
      onDone()
    } catch (err) { alert(err.response?.data?.error || 'Allocation failed') }
    finally { setLoading(false) }
  }
  const f = (label, id, ch) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold font-sans text-inkMuted uppercase tracking-wide" htmlFor={id}>{label}</label>
      {ch}
    </div>
  )
  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {f('Event', 'al-event',
        <select id="al-event" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.eventId} onChange={e => set('eventId', e.target.value)} required>
          <option value="">Select event</option>
          {events.map(e => <option key={e.event_id} value={e.event_id}>{e.event_name}</option>)}
        </select>
      )}
      {f('Resource', 'al-res',
        <select id="al-res" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.resourceId} onChange={e => set('resourceId', e.target.value)} required>
          <option value="">Select resource</option>
          {resources.map(r => <option key={r.resource_id} value={r.resource_id}>{r.resource_name} (avail: {r.quantity_available})</option>)}
        </select>
      )}
      {f('Quantity', 'al-qty',
        <input id="al-qty" type="number" min="1" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans" value={form.quantityAllocated} onChange={e => set('quantityAllocated', e.target.value)} required />
      )}
      <div className="col-span-full flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        <Button type="submit" disabled={loading} id="btn-allocate">{loading ? 'Allocating…' : 'Allocate'}</Button>
      </div>
    </form>
  )
}

const STATUS_PILL = { available: 'bg-emerald-100 text-emerald-700', depleted: 'bg-red-100 text-red-700', maintenance: 'bg-gray-100 text-gray-600', booked: 'bg-amber-100 text-amber-700', under_maintenance: 'bg-gray-100 text-gray-600' }

export default function ResourcesTab({ user }) {
  const [venues, setVenues] = useState([])
  const [resources, setResources] = useState([])
  const [events, setEvents] = useState([])
  const [showAddVenue, setShowAddVenue] = useState(false)
  const [showAddResource, setShowAddResource] = useState(false)
  const [showAllocate, setShowAllocate] = useState(false)

  const isAdmin = user.role === 'admin'

  const load = async () => {
    try {
      const [v, r, e] = await Promise.all([resourcesApi.listVenues(), resourcesApi.listResources(), eventsApi.list({})])
      setVenues(v.data)
      setResources(r.data)
      setEvents(e.data)
    } catch (err) { console.error(err) }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="space-y-8">
      {/* Venues */}
      <div className="space-y-4">
        <SectionHeader title="Venues" sub="Track all bookable spaces and their availability." onAdd={isAdmin ? () => setShowAddVenue(v => !v) : null} addLabel="Add Venue" id="btn-open-add-venue" />
        {showAddVenue && (
          <Card><CardContent className="pt-4"><AddVenueForm onDone={() => { setShowAddVenue(false); load() }} /></CardContent></Card>
        )}
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {venues.length === 0 && <p className="text-sm font-sans text-inkMuted text-center py-8 col-span-3">No venues yet.</p>}
          {venues.map(v => (
            <Card key={v.venue_id} className="hover:border-accent/40 transition-colors">
              <CardHeader className="pb-1">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-sm flex items-center gap-2"><MapPin className="w-4 h-4 text-accent" />{v.venue_name}</CardTitle>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-sans font-semibold ${STATUS_PILL[v.availability_status] || 'bg-gray-100 text-gray-600'}`}>{v.availability_status}</span>
                </div>
                <CardDescription className="font-sans text-xs">{v.location} · Cap: {v.capacity}</CardDescription>
              </CardHeader>
              {v.facilities && <CardContent><p className="text-xs font-sans text-inkMuted">{v.facilities}</p></CardContent>}
            </Card>
          ))}
        </div>
      </div>

      {/* Resources */}
      <div className="space-y-4">
        <SectionHeader title="Resources & Equipment" sub="Inventory with auto-deduction via triggers." onAdd={isAdmin ? () => setShowAddResource(r => !r) : null} addLabel="Add Resource" id="btn-open-add-resource" />
        {isAdmin && <Button variant="secondary" size="sm" onClick={() => setShowAllocate(v => !v)} id="btn-open-allocate">Allocate to Event</Button>}
        {showAddResource && (
          <Card><CardContent className="pt-4"><AddResourceForm onDone={() => { setShowAddResource(false); load() }} /></CardContent></Card>
        )}
        {showAllocate && (
          <Card>
            <CardHeader><CardTitle>Allocate Resource to Event</CardTitle><CardDescription className="font-sans text-xs">Triggers auto-deduct quantity from inventory.</CardDescription></CardHeader>
            <CardContent><AllocateResourceForm events={events} resources={resources} onDone={() => { setShowAllocate(false); load() }} /></CardContent>
          </Card>
        )}
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {resources.length === 0 && <p className="text-sm font-sans text-inkMuted text-center py-8 col-span-3">No resources yet.</p>}
          {resources.map(r => (
            <Card key={r.resource_id} className="hover:border-accent/40 transition-colors">
              <CardHeader className="pb-1">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-sm flex items-center gap-2"><Cpu className="w-4 h-4 text-accent" />{r.resource_name}</CardTitle>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-sans font-semibold ${STATUS_PILL[r.status] || 'bg-gray-100 text-gray-600'}`}>{r.status}</span>
                </div>
                <CardDescription className="font-sans text-xs">{r.resource_type} · Available: {r.quantity_available}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
