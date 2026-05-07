const db = require('../db/database')

async function submitEventProposal(payload) {
  const [result] = await db.execute(
    `CALL sp_submit_event_proposal(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.societyId,
      payload.eventName,
      payload.description || null,
      payload.eventType,
      payload.eventDate,
      payload.startTime,
      payload.endTime,
      payload.venueId || null,
      payload.expectedParticipants,
      payload.budgetEstimate || 0,
      payload.submittedBy || null
    ]
  )
  
  // To get eventId we might need to query it since it's not an OUT param.
  // Actually, wait, LAST_INSERT_ID() can be retrieved or we just assume it's created.
  // We'll return a success status for now.
  return { success: true }
}

async function approveEvent({ eventId, approverId, approvalStatus, comments }) {
  if (!['approved', 'rejected'].includes(approvalStatus)) {
    throw new Error('approvalStatus must be approved or rejected')
  }

  const [eventRows] = await db.query(
    `SELECT event_id, society_id, current_status
     FROM Event
     WHERE event_id = ?
     LIMIT 1`,
    [eventId]
  )

  if (eventRows.length === 0) {
    throw new Error('Event not found')
  }

  if (!['pending_l1', 'pending_l2'].includes(eventRows[0].current_status)) {
    throw new Error('Event is not pending approval')
  }

  const [pendingRows] = await db.query(
    `SELECT approval_level, approver_role
     FROM Event_Approval
     WHERE event_id = ? AND approval_status = 'pending'
     ORDER BY approval_level ASC
     LIMIT 1`,
    [eventId]
  )

  if (pendingRows.length === 0) {
    throw new Error('No pending approval stage found')
  }

  const pending = pendingRows[0]
  const [actorRows] = await db.query(
    `SELECT member_id, role, society_id, status
     FROM Member
     WHERE member_id = ?
     LIMIT 1`,
    [approverId]
  )

  if (actorRows.length === 0 || actorRows[0].status !== 'active') {
    throw new Error('Approver is invalid')
  }

  const actor = actorRows[0]
  if (actor.role !== pending.approver_role) {
    throw new Error('Approver role mismatch for current approval stage')
  }

  if (!actor.society_id || actor.society_id !== eventRows[0].society_id) {
    throw new Error('Approver is not authorized for this society')
  }

  const [result] = await db.execute(
    `CALL sp_approve_event(?, ?, ?, ?)`,
    [
      eventId,
      approverId,
      approvalStatus,
      comments || null
    ]
  )
  return { updated: result.affectedRows }
}

async function listEvents(filters = {}) {
  const params = []
  const clauses = []

  if (filters.societyId) {
    clauses.push('e.society_id = ?')
    params.push(filters.societyId)
  }

  if (filters.status) {
    clauses.push('e.current_status = ?')
    params.push(filters.status)
  }

  if (filters.submittedBy) {
    clauses.push('e.submitted_by = ?')
    params.push(filters.submittedBy)
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''

  const [rows] = await db.query(
    `SELECT e.*, s.name AS society_name, v.venue_name
     FROM Event e
     JOIN Society s ON s.society_id = e.society_id
     LEFT JOIN Venue v ON v.venue_id = e.venue_id
     ${where}
     ORDER BY e.event_date DESC`,
    params
  )
  return rows
}

async function getEventApprovals(eventId) {
  const [rows] = await db.execute(
    `SELECT ea.*, m.name AS approver_name
     FROM Event_Approval ea
     LEFT JOIN Member m ON m.member_id = ea.approver_id
     WHERE ea.event_id = ?
     ORDER BY ea.approval_level ASC`,
    [eventId]
  )
  return rows
}

async function getEventById(eventId) {
  const [rows] = await db.query(
    `SELECT event_id, society_id, submitted_by
     FROM Event
     WHERE event_id = ?
     LIMIT 1`,
    [eventId]
  )
  return rows[0] || null
}

module.exports = {
  submitEventProposal,
  approveEvent,
  listEvents,
  getEventApprovals,
  getEventById,
}
