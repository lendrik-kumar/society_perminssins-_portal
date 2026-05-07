const db = require('../db/database')

async function getEventStatsBySociety() {
  const [rows] = await db.query(
    `SELECT s.society_id, s.name AS society_name, s.category,
            COUNT(e.event_id) AS total_events,
            SUM(CASE WHEN e.current_status = 'approved' THEN 1 ELSE 0 END) AS approved_events,
            SUM(CASE WHEN e.current_status LIKE 'pending%' THEN 1 ELSE 0 END) AS pending_events,
            SUM(CASE WHEN e.current_status = 'rejected' THEN 1 ELSE 0 END) AS rejected_events,
            COALESCE(SUM(e.budget_estimate), 0) AS total_budget,
            COALESCE(AVG(e.expected_participants), 0) AS avg_participants
     FROM Society s
     LEFT JOIN Event e ON e.society_id = s.society_id
     GROUP BY s.society_id
     ORDER BY total_events DESC`
  )
  return rows
}

async function getApprovalStatsByLevel() {
  const [rows] = await db.query(
    `SELECT approval_level, approval_status, COUNT(*) AS total
     FROM Event_Approval
     GROUP BY approval_level, approval_status
     ORDER BY approval_level ASC`
  )
  return rows
}

async function getMonthlyEventReport({ societyId, month }) {
  const result = {
    societyId,
    month,
    events: [],
    totalEvents: 0,
    totalBudget: 0,
    totalParticipants: 0,
  }

  const [rows] = await db.query(
    `SELECT e.event_id, e.event_name, e.event_date, e.current_status,
            e.expected_participants, e.budget_estimate, e.event_type,
            v.venue_name
     FROM Event e
     LEFT JOIN Venue v ON v.venue_id = e.venue_id
     WHERE e.society_id = ? AND DATE_FORMAT(e.event_date, '%Y-%m') = ?
     ORDER BY e.event_date ASC`,
    [societyId, month]
  )

  for (const row of rows) {
    result.events.push(row)
    result.totalBudget += Number(row.budget_estimate) || 0
    result.totalParticipants += row.expected_participants || 0
  }

  result.totalEvents = result.events.length
  return result
}

async function getDashboardStats() {
  const [societies] = await db.query(`SELECT COUNT(*) AS cnt FROM Society WHERE status = 'active'`)
  const [pendingEvents] = await db.query(`SELECT COUNT(*) AS cnt FROM Event WHERE current_status LIKE 'pending%'`)
  const [approvedEvents] = await db.query(`SELECT COUNT(*) AS cnt FROM Event WHERE current_status = 'approved'`)
  const [pendingPerms] = await db.query(`SELECT COUNT(*) AS cnt FROM Night_Permission WHERE current_status LIKE 'pending%'`)
  const [totalMembers] = await db.query(`SELECT COUNT(*) AS cnt FROM Member WHERE status = 'active'`)
  const [venueConflicts] = await db.query(
    `SELECT COUNT(*) AS cnt FROM Event e1
     WHERE EXISTS (
       SELECT 1 FROM Event e2
       WHERE e2.event_id != e1.event_id
         AND e2.venue_id = e1.venue_id
         AND e2.event_date = e1.event_date
         AND e2.current_status NOT IN ('rejected','cancelled')
         AND e1.current_status NOT IN ('rejected','cancelled')
         AND NOT (e2.end_time <= e1.start_time OR e2.start_time >= e1.end_time)
     )`
  )

  return {
    activeSocieties: societies[0]?.cnt || 0,
    pendingEvents: pendingEvents[0]?.cnt || 0,
    approvedEvents: approvedEvents[0]?.cnt || 0,
    pendingNightPermissions: pendingPerms[0]?.cnt || 0,
    totalMembers: totalMembers[0]?.cnt || 0,
    venueConflicts: venueConflicts[0]?.cnt || 0,
  }
}

async function getRecentActivity() {
  const [events] = await db.query(
    `SELECT 'event' AS type, e.event_id AS id, e.event_name AS title,
            e.current_status AS status, e.submission_date AS date,
            s.name AS society_name
     FROM Event e
     JOIN Society s ON s.society_id = e.society_id
     ORDER BY e.submission_date DESC LIMIT 5`
  )

  const [perms] = await db.query(
    `SELECT 'permission' AS type, np.permission_id AS id,
            'Night Permission' AS title,
            np.current_status AS status, np.submission_date AS date,
            s.name AS society_name
     FROM Night_Permission np
     JOIN Society s ON s.society_id = np.society_id
     ORDER BY np.submission_date DESC LIMIT 5`
  )

  return [...events, ...perms].sort((a, b) => (new Date(a.date) > new Date(b.date) ? -1 : 1)).slice(0, 10)
}

async function getApprovalTimeStats() {
  const [rows] = await db.query(
    `SELECT
       ea.approval_level,
       COUNT(*) AS total_decided,
       AVG(DATEDIFF(ea.approval_timestamp, e.submission_date)) AS avg_days_to_decide
     FROM Event_Approval ea
     JOIN Event e ON e.event_id = ea.event_id
     WHERE ea.approval_status IN ('approved','rejected')
       AND ea.approval_timestamp IS NOT NULL
     GROUP BY ea.approval_level
     ORDER BY ea.approval_level ASC`
  )
  return rows
}

async function getTopSocietiesByEvents(minEvents = 1) {
  const [rows] = await db.query(
    `SELECT s.society_id, s.name AS society_name, s.category, COUNT(e.event_id) AS total_events
     FROM Society s
     JOIN Event e ON e.society_id = s.society_id
     GROUP BY s.society_id
     HAVING COUNT(e.event_id) >= ?
     ORDER BY total_events DESC
     LIMIT 10`,
    [minEvents]
  )
  return rows
}

module.exports = {
  getEventStatsBySociety,
  getApprovalStatsByLevel,
  getMonthlyEventReport,
  getDashboardStats,
  getRecentActivity,
  getApprovalTimeStats,
  getTopSocietiesByEvents,
}
