import { useEffect, useState } from 'react'
import { membersApi } from '../api/index'
import { X, Bell, CheckCheck } from 'lucide-react'
import { Button } from './ui/button'

const TYPE_COLORS = {
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  approval_required: 'bg-amber-100 text-amber-700',
  reminder: 'bg-blue-100 text-blue-700',
  info: 'bg-gray-100 text-gray-600',
}

export default function NotificationsPanel({ onClose }) {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    membersApi.notifications().then(res => setNotifications(res.data)).catch(console.error)
  }, [])

  const markAllRead = async () => {
    setLoading(true)
    try {
      await membersApi.markRead()
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })))
    } catch (e) { console.error(e) }
    finally { setLoading(false); onClose() }
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-card border-l border-line shadow-2xl flex flex-col h-full">
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-accent" />
            <h2 className="font-semibold">Notifications</h2>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={markAllRead} disabled={loading} id="btn-mark-all-read">
              <CheckCheck className="w-4 h-4 mr-1" /> Mark all read
            </Button>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-accentSoft transition-colors" id="btn-close-notifications">
              <X className="w-4 h-4 text-inkMuted" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-line/50">
          {notifications.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-inkMuted">
              <Bell className="w-10 h-10 opacity-20" />
              <p className="text-sm font-sans">You're all caught up!</p>
            </div>
          )}
          {notifications.map(n => (
            <div key={n.notification_id} className={`px-5 py-4 transition-colors ${n.is_read ? 'opacity-60' : 'bg-accentSoft/20'}`}>
              <div className="flex items-start gap-3">
                <span className={`mt-0.5 text-xs px-2 py-0.5 rounded-full font-sans font-semibold flex-shrink-0 ${TYPE_COLORS[n.notification_type] || 'bg-gray-100 text-gray-600'}`}>
                  {n.notification_type?.replace('_', ' ')}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-sans leading-snug">{n.message}</p>
                  {(n.event_name || n.perm_purpose) && (
                    <p className="text-xs font-sans text-inkMuted mt-1 truncate">
                      {n.event_name || n.perm_purpose}
                    </p>
                  )}
                  <p className="text-xs font-sans text-inkMuted mt-1">{n.created_at?.slice(0, 16)}</p>
                </div>
                {!n.is_read && <span className="w-2 h-2 bg-accent rounded-full flex-shrink-0 mt-1.5" />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
