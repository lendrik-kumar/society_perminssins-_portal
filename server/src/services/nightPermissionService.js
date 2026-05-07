const db = require('../db/database')

async function requestNightPermission(payload) {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const [permResult] = await connection.query(
      `INSERT INTO Night_Permission (society_id, requested_by, event_id, permission_date, start_time, end_time,
        number_of_members, purpose, current_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending_l1')`,
      [
        payload.societyId,
        payload.requestedBy,
        payload.eventId || null,
        payload.permissionDate,
        payload.startTime,
        payload.endTime,
        payload.numberOfMembers,
        payload.purpose
      ]
    )

    const permissionId = permResult.insertId

    await connection.query(
      `INSERT INTO Night_Permission_Approval (permission_id, approver_role, approval_level)
       VALUES (?, 'faculty_advisor', 1)`,
      [permissionId]
    )

    await connection.commit()
    return { permissionId }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

async function approveNightPermission({ permissionId, approverId, approvalStatus, comments }) {
  if (!['approved', 'rejected'].includes(approvalStatus)) {
    throw new Error('approvalStatus must be approved or rejected')
  }

  const [permissionRows] = await db.query(
    `SELECT permission_id, society_id, current_status
     FROM Night_Permission
     WHERE permission_id = ?
     LIMIT 1`,
    [permissionId]
  )

  if (permissionRows.length === 0) {
    throw new Error('Night permission request not found')
  }

  if (!['pending_l1', 'pending_l2'].includes(permissionRows[0].current_status)) {
    throw new Error('Night permission request is not pending approval')
  }

  const [pendingRows] = await db.query(
    `SELECT approval_level, approver_role
     FROM Night_Permission_Approval
     WHERE permission_id = ? AND approval_status = 'pending'
     ORDER BY approval_level ASC
     LIMIT 1`,
    [permissionId]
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

  if (!actor.society_id || actor.society_id !== permissionRows[0].society_id) {
    throw new Error('Approver is not authorized for this society')
  }

  const [result] = await db.execute(
    `CALL sp_approve_night_permission(?, ?, ?, ?)`,
    [permissionId, approverId, approvalStatus, comments || null]
  )

  return { updated: result.affectedRows }
}

async function listNightPermissions(filters = {}) {
  const params = []
  const clauses = []

  if (filters.societyId) {
    clauses.push('np.society_id = ?')
    params.push(filters.societyId)
  }

  if (filters.status) {
    clauses.push('np.current_status = ?')
    params.push(filters.status)
  }

  if (filters.requestedBy) {
    clauses.push('np.requested_by = ?')
    params.push(filters.requestedBy)
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''

  const [rows] = await db.query(
    `SELECT np.*, s.name AS society_name, m.name AS requested_by_name
     FROM Night_Permission np
     JOIN Society s ON s.society_id = np.society_id
     JOIN Member m ON m.member_id = np.requested_by
     ${where}
     ORDER BY np.permission_date DESC`,
    params
  )

  return rows
}

async function getNightPermissionApprovals(permissionId) {
  const [rows] = await db.query(
    `SELECT npa.*, m.name AS approver_name
     FROM Night_Permission_Approval npa
     LEFT JOIN Member m ON m.member_id = npa.approver_id
     WHERE npa.permission_id = ?
     ORDER BY npa.approval_level ASC`,
    [permissionId]
  )
  return rows
}

async function getNightPermissionById(permissionId) {
  const [rows] = await db.query(
    `SELECT permission_id, society_id, requested_by
     FROM Night_Permission
     WHERE permission_id = ?
     LIMIT 1`,
    [permissionId]
  )
  return rows[0] || null
}

module.exports = {
  requestNightPermission,
  approveNightPermission,
  listNightPermissions,
  getNightPermissionApprovals,
  getNightPermissionById,
}
