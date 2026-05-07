import api from './client'

export const eventsApi = {
  list: (params) => api.get('/events', { params }),
  submit: (data) => api.post('/events', data),
  approve: (eventId, data) => api.post(`/events/${eventId}/approve`, data),
  getApprovals: (eventId) => api.get(`/events/${eventId}/approvals`),
}

export const nightPermissionsApi = {
  list: (params) => api.get('/night-permissions', { params }),
  submit: (data) => api.post('/night-permissions', data),
  approve: (permissionId, data) => api.post(`/night-permissions/${permissionId}/approve`, data),
  getApprovals: (permissionId) => api.get(`/night-permissions/${permissionId}/approvals`),
}

export const societiesApi = {
  list: () => api.get('/societies'),
  get: (id) => api.get(`/societies/${id}`),
  create: (data) => api.post('/societies', data),
}

export const resourcesApi = {
  listVenues: () => api.get('/resources/venues'),
  createVenue: (data) => api.post('/resources/venues', data),
  listResources: () => api.get('/resources/resources'),
  createResource: (data) => api.post('/resources/resources', data),
  allocate: (eventId, data) => api.post(`/resources/events/${eventId}/resources`, data),
}

export const membersApi = {
  list: (params) => api.get('/members', { params }),
  get: (id) => api.get(`/members/${id}`),
  listPositions: () => api.get('/members/positions/all'),
  assignPosition: (data) => api.post('/members/positions', data),
  notifications: (unread) =>
    api.get('/members/notifications', { params: { unread: unread ? 'true' : undefined } }),
  unreadCount: () => api.get('/members/notifications/unread-count'),
  markRead: () => api.put('/members/notifications/read'),
  auditLog: (params) => api.get('/members/audit-log', { params }),
  batchComplete: () => api.post('/members/batch/complete-expired'),
  checkVenueAvailability: (params) => api.get('/members/venue-availability', { params }),
}

export const reportsApi = {
  dashboardStats: () => api.get('/reports/dashboard-stats'),
  recentActivity: () => api.get('/reports/recent-activity'),
  eventStats: () => api.get('/reports/event-stats'),
  approvalStats: () => api.get('/reports/approval-stats'),
  approvalTimeStats: () => api.get('/reports/approval-time-stats'),
  topSocieties: (minEvents) =>
    api.get('/reports/top-societies', { params: { minEvents } }),
  monthly: (societyId, month) =>
    api.get(`/reports/society/${societyId}/monthly`, { params: { month } }),
}

export const adminApi = {
  runSql: (sql) => api.post('/admin/sql', { sql }),
}
