import { useEffect, useState, useCallback } from 'react'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { membersApi, reportsApi } from '../api/index'
import EventsTab from '../components/EventsTab'
import NightPermissionsTab from '../components/NightPermissionsTab'
import ResourcesTab from '../components/ResourcesTab'
import MembersTab from '../components/MembersTab'
import ReportsTab from '../components/ReportsTab'
import NotificationsPanel from '../components/NotificationsPanel'
import { Bell, LayoutDashboard, Calendar, Moon, Package, Users, BarChart2, LogOut, TerminalSquare } from 'lucide-react'
import SqlRunnerTab from '../components/SqlRunnerTab'

function StatCard({ label, value, sub, color }) {
  return (
    <Card className="relative overflow-hidden">
      <div className={`absolute top-0 left-0 w-1 h-full ${color}`} />
      <CardHeader className="pb-1">
        <CardDescription className="font-sans text-xs uppercase tracking-widest">{label}</CardDescription>
        <CardTitle className="text-4xl font-bold">{value}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="font-sans text-xs text-inkMuted">{sub}</p>
      </CardContent>
    </Card>
  )
}

function Dashboard({ user, onLogout }) {
  const [stats, setStats] = useState(null)
  const [activity, setActivity] = useState([])
  const [unread, setUnread] = useState(0)
  const [showNotifications, setShowNotifications] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')

  const loadStats = useCallback(async () => {
    setStatsLoading(true)
    setStatsError('')
    try {
      const [s, a, u] = await Promise.all([
        reportsApi.dashboardStats(),
        reportsApi.recentActivity(),
        membersApi.unreadCount(),
      ])
      setStats(s.data)
      setActivity(a.data)
      setUnread(u.data.count)
    } catch (e) {
      setStatsError(e.response?.data?.error || 'Failed to load dashboard data')
    } finally {
      setStatsLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadStats()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loadStats])

  const statusColor = (s) => {
    if (!s) return 'bg-gray-200 text-gray-700'
    if (s.includes('approved') || s === 'approved') return 'bg-emerald-100 text-emerald-700'
    if (s.includes('pending')) return 'bg-amber-100 text-amber-700'
    if (s === 'rejected') return 'bg-red-100 text-red-700'
    if (s === 'completed') return 'bg-blue-100 text-blue-700'
    return 'bg-gray-100 text-gray-600'
  }

  const tabs = [
    { value: 'overview', label: 'Overview', icon: LayoutDashboard },
    { value: 'events', label: 'Events', icon: Calendar },
    { value: 'permissions', label: 'Night Perms', icon: Moon },
    { value: 'resources', label: 'Resources', icon: Package },
    { value: 'members', label: 'Members', icon: Users },
    { value: 'reports', label: 'Reports', icon: BarChart2 },
  ]

  const visibleTabs = user?.role === 'admin'
    ? [...tabs, { value: 'sql', label: 'SQL Runner', icon: TerminalSquare }]
    : tabs

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-accentSoft flex items-center justify-center text-xs font-bold text-accent">CSP</div>
            <div>
              <p className="text-sm font-semibold">College Society Portal</p>
              <p className="text-xs text-inkMuted font-sans">UCS310 · DBMS</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="accent" className="font-sans text-xs">{user?.role?.replace('_', ' ').toUpperCase()}</Badge>
            <p className="text-sm font-sans text-inkMuted hidden md:block">{user?.name}</p>
            <button
              id="btn-notifications"
              onClick={() => setShowNotifications(v => !v)}
              className="relative p-2 rounded-xl hover:bg-accentSoft transition-colors"
            >
              <Bell className="w-5 h-5 text-inkMuted" />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 bg-accent text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">{unread}</span>
              )}
            </button>
            <Button variant="ghost" size="sm" onClick={onLogout} id="btn-logout">
              <LogOut className="w-4 h-4 mr-1" /> Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Notification overlay */}
      {showNotifications && (
        <NotificationsPanel
          user={user}
          onClose={() => { setShowNotifications(false); loadStats() }}
        />
      )}

      {/* Nav tabs */}
      <div className="border-b border-line bg-card">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex gap-1 overflow-x-auto py-2">
            {visibleTabs.map(t => (
              <button
                key={t.value}
                id={`tab-${t.value}`}
                onClick={() => setActiveTab(t.value)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-sans font-medium whitespace-nowrap transition-all ${
                  activeTab === t.value
                    ? 'bg-accent text-white'
                    : 'text-inkMuted hover:bg-accentSoft hover:text-ink'
                }`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="mx-auto max-w-7xl w-full px-6 py-8 flex-1">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div>
              <h1 className="text-2xl font-semibold mb-1">Welcome, {user?.name} 👋</h1>
              <p className="font-sans text-sm text-inkMuted">Here's what's happening across all societies today.</p>
            </div>
            {statsLoading && <p className="text-sm font-sans text-inkMuted">Loading dashboard…</p>}
            {statsError && (
              <div className="flex items-center gap-3">
                <p className="text-sm text-red-600">{statsError}</p>
                <Button size="sm" variant="secondary" onClick={loadStats}>Retry</Button>
              </div>
            )}
            {!statsLoading && stats && (
              <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                <StatCard label="Active Societies" value={stats.activeSocieties} sub="Currently running" color="bg-accent" />
                <StatCard label="Pending Events" value={stats.pendingEvents} sub="Awaiting approval" color="bg-amber-400" />
                <StatCard label="Approved Events" value={stats.approvedEvents} sub="Fully cleared" color="bg-emerald-500" />
                <StatCard label="Night Perms" value={stats.pendingNightPermissions} sub="Pending review" color="bg-purple-400" />
                <StatCard label="Total Members" value={stats.totalMembers} sub="Active users" color="bg-blue-400" />
                <StatCard label="Venue Conflicts" value={stats.venueConflicts} sub="Detected" color="bg-red-400" />
              </div>
            )}
            <div>
              <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
              <div className="space-y-3">
                {activity.length === 0 && (
                  <p className="text-sm font-sans text-inkMuted text-center py-8">No recent activity.</p>
                )}
                {activity.map((item, i) => (
                  <div key={i} className="flex items-center justify-between bg-card border border-line rounded-xl px-4 py-3 hover:border-accent/40 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${item.type === 'event' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'}`}>
                        {item.type === 'event' ? 'E' : 'N'}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{item.title}</p>
                        <p className="text-xs font-sans text-inkMuted">{item.society_name} · {item.date}</p>
                      </div>
                    </div>
                    <span className={`text-xs font-sans px-2 py-1 rounded-full font-semibold ${statusColor(item.status)}`}>
                      {item.status?.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        {activeTab === 'events' && <EventsTab user={user} />}
        {activeTab === 'permissions' && <NightPermissionsTab user={user} />}
        {activeTab === 'resources' && <ResourcesTab user={user} />}
        {activeTab === 'members' && <MembersTab user={user} />}
        {activeTab === 'reports' && <ReportsTab user={user} />}
        {activeTab === 'sql' && user?.role === 'admin' && <SqlRunnerTab />}
      </main>
    </div>
  )
}

export default Dashboard
