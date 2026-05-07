import { useEffect, useState } from 'react'
import { reportsApi, societiesApi } from '../api/index'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card'
import { Button } from './ui/button'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts'

const PIE_COLORS = ['#d87b2c', '#10b981', '#ef4444', '#8b5cf6', '#3b82f6', '#f59e0b']

export default function ReportsTab() {
  const [eventStats, setEventStats] = useState([])
  const [approvalStats, setApprovalStats] = useState([])
  const [approvalTime, setApprovalTime] = useState([])
  const [topSocieties, setTopSocieties] = useState([])
  const [monthly, setMonthly] = useState(null)
  const [monthlyParams, setMonthlyParams] = useState({ societyId: '', month: new Date().toISOString().slice(0, 7) })
  const [societies, setSocieties] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    Promise.all([
      reportsApi.eventStats(),
      reportsApi.approvalStats(),
      reportsApi.approvalTimeStats(),
      reportsApi.topSocieties(1),
      societiesApi.list(),
    ]).then(([es, as, at, ts, so]) => {
      setEventStats(es.data)
      setApprovalStats(as.data)
      setApprovalTime(at.data)
      setTopSocieties(ts.data)
      setSocieties(so.data)
    }).catch(console.error)
  }, [])

  const loadMonthly = async () => {
    if (!monthlyParams.societyId || !monthlyParams.month) return
    setLoading(true)
    try {
      const res = await reportsApi.monthly(monthlyParams.societyId, monthlyParams.month)
      setMonthly(res.data)
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  // Approval stats aggregated for pie chart
  const pieData = approvalStats.reduce((acc, row) => {
    const key = `L${row.approval_level} ${row.approval_status}`
    acc.push({ name: key, value: row.total })
    return acc
  }, [])

  // Bar chart: events per society
  const barData = eventStats.map(s => ({
    name: s.society_name?.length > 12 ? s.society_name.slice(0, 12) + '…' : s.society_name,
    events: s.total_events,
    budget: Math.round((s.total_budget || 0) / 1000),
  }))

  // Approval time bar chart
  const timeData = approvalTime.map(t => ({
    name: `Level ${t.approval_level}`,
    avgDays: Math.round((t.avg_days_to_decide || 0) * 10) / 10,
  }))

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold">Analytics & Reports</h2>
        <p className="text-sm font-sans text-inkMuted">Powered by aggregate queries, GROUP BY/HAVING, and cursor-based monthly reports.</p>
      </div>

      {/* Top metrics */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Events per Society Bar chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Events by Society</CardTitle>
            <CardDescription className="font-sans text-xs">Total events organized (COUNT + GROUP BY)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fontFamily: 'Manrope' }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ fontFamily: 'Manrope', fontSize: 12 }} />
                <Bar dataKey="events" fill="#d87b2c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Approval status pie */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Approval Status Distribution</CardTitle>
            <CardDescription className="font-sans text-xs">Across all levels (GROUP BY approval_level, approval_status)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false} fontSize={9}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ fontFamily: 'Manrope', fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Avg approval time */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Avg. Approval Time (days)</CardTitle>
            <CardDescription className="font-sans text-xs">AVG(julianday) per approval level</CardDescription>
          </CardHeader>
          <CardContent>
            {timeData.length === 0 ? (
              <p className="text-sm font-sans text-inkMuted text-center py-8">No completed approvals yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={timeData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'Manrope' }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontFamily: 'Manrope', fontSize: 12 }} />
                  <Bar dataKey="avgDays" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Top societies table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Societies by Events</CardTitle>
            <CardDescription className="font-sans text-xs">GROUP BY society HAVING COUNT ≥ 1</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {topSocieties.length === 0 && <p className="text-sm font-sans text-inkMuted text-center py-4">No data.</p>}
              {topSocieties.map((s, i) => (
                <div key={s.society_id} className="flex items-center justify-between py-1.5 border-b border-line/50 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-accentSoft text-accent text-xs font-bold flex items-center justify-center">{i + 1}</span>
                    <div>
                      <p className="text-sm font-semibold">{s.society_name}</p>
                      <p className="text-xs font-sans text-inkMuted">{s.category}</p>
                    </div>
                  </div>
                  <span className="text-xl font-bold text-accent">{s.total_events}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly report */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Event Report</CardTitle>
          <CardDescription className="font-sans text-xs">Cursor-based sp_generate_monthly_report — iterates events for the selected month.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold font-sans text-inkMuted uppercase tracking-wide">Society</label>
              <select
                id="mr-society"
                className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans"
                value={monthlyParams.societyId}
                onChange={e => setMonthlyParams(p => ({ ...p, societyId: e.target.value }))}
              >
                <option value="">Select society</option>
                {societies.map(s => <option key={s.society_id} value={s.society_id}>{s.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold font-sans text-inkMuted uppercase tracking-wide">Month</label>
              <input
                id="mr-month"
                type="month"
                className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-sans"
                value={monthlyParams.month}
                onChange={e => setMonthlyParams(p => ({ ...p, month: e.target.value }))}
              />
            </div>
            <Button onClick={loadMonthly} disabled={loading || !monthlyParams.societyId} id="btn-run-monthly-report">
              {loading ? 'Running…' : 'Run Report'}
            </Button>
          </div>

          {monthly && (
            <div className="space-y-3">
              <div className="flex gap-6 text-sm font-sans">
                <span>Total Events: <strong>{monthly.totalEvents}</strong></span>
                <span>Total Budget: <strong>₹{monthly.totalBudget?.toLocaleString()}</strong></span>
                <span>Total Participants: <strong>{monthly.totalParticipants}</strong></span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-sans">
                  <thead>
                    <tr className="border-b border-line text-inkMuted">
                      <th className="text-left py-2 px-3">Event</th>
                      <th className="text-left py-2 px-3">Date</th>
                      <th className="text-left py-2 px-3">Type</th>
                      <th className="text-left py-2 px-3">Venue</th>
                      <th className="text-left py-2 px-3">Participants</th>
                      <th className="text-left py-2 px-3">Budget</th>
                      <th className="text-left py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthly.events.map(e => (
                      <tr key={e.event_id} className="border-b border-line/50 hover:bg-accentSoft/30 transition-colors">
                        <td className="py-2 px-3 font-semibold">{e.event_name}</td>
                        <td className="py-2 px-3 text-inkMuted">{e.event_date}</td>
                        <td className="py-2 px-3 text-inkMuted">{e.event_type}</td>
                        <td className="py-2 px-3 text-inkMuted">{e.venue_name || 'TBD'}</td>
                        <td className="py-2 px-3 text-inkMuted">{e.expected_participants}</td>
                        <td className="py-2 px-3 text-inkMuted">₹{e.budget_estimate?.toLocaleString()}</td>
                        <td className="py-2 px-3">
                          <span className={`px-2 py-0.5 rounded-full font-semibold text-xs ${e.current_status === 'approved' ? 'bg-emerald-100 text-emerald-700' : e.current_status?.includes('pending') ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>
                            {e.current_status?.replace(/_/g, ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {monthly.events.length === 0 && (
                      <tr><td colSpan={7} className="text-center py-6 text-inkMuted">No events for this month.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
