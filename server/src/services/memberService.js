const db = require('../db/database')

async function listMembers(filters = {}) {
  const clauses = []
  const params = []

  if (filters.societyId) {
    clauses.push('m.society_id = ?')
    params.push(filters.societyId)
  }
  if (filters.role) {
    clauses.push('m.role = ?')
    params.push(filters.role)
  }
  if (filters.status) {
    clauses.push('m.status = ?')
    params.push(filters.status)
  }
  if (filters.memberId) {
    clauses.push('m.member_id = ?')
    params.push(filters.memberId)
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''

  const [rows] = await db.query(
    `SELECT m.member_id, m.enrollment_number, m.name, m.email, m.phone,
            m.department, m.year, m.joining_date, m.role, m.society_id, m.status,
            s.name AS society_name
     FROM Member m
     LEFT JOIN Society s ON s.society_id = m.society_id
     ${where}
     ORDER BY m.name ASC`,
    params
  )

  return rows
}

async function getMemberById(memberId) {
  const [rows] = await db.query(
    `SELECT m.member_id, m.enrollment_number, m.name, m.email, m.phone,
            m.department, m.year, m.joining_date, m.role, m.society_id, m.status,
            s.name AS society_name
     FROM Member m
     LEFT JOIN Society s ON s.society_id = m.society_id
     WHERE m.member_id = ?`,
    [memberId]
  )
  return rows[0] || null
}

async function getMemberCurrentPosition(memberId, societyId) {
  const [rows] = await db.query(
    `SELECT mp.member_position_id, p.position_name, p.authority_level, p.approval_privilege,
            mp.assignment_date, mp.is_current, s.name AS society_name
     FROM Member_Position mp
     JOIN \\\`Position\\\` p ON p.position_id = mp.position_id
     JOIN Society s ON s.society_id = mp.society_id
     WHERE mp.member_id = ? AND mp.society_id = ? AND mp.is_current = 1
     LIMIT 1`,
    [memberId, societyId]
  )
  return rows[0] || null
}

async function listMemberPositions(memberId) {
  const [rows] = await db.query(
    `SELECT mp.*, p.position_name, p.authority_level, p.approval_privilege,
            s.name AS society_name
     FROM Member_Position mp
     JOIN \\\`Position\\\` p ON p.position_id = mp.position_id
     JOIN Society s ON s.society_id = mp.society_id
     WHERE mp.member_id = ?
     ORDER BY mp.assignment_date DESC`,
    [memberId]
  )
  return rows
}

async function assignPosition({ memberId, positionId, societyId }) {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()

    const [currentRows] = await connection.query(
      `SELECT member_position_id, position_id
       FROM Member_Position
       WHERE member_id = ? AND society_id = ? AND is_current = 1
       LIMIT 1`,
      [memberId, societyId]
    )

    if (currentRows.length > 0 && Number(currentRows[0].position_id) === Number(positionId)) {
      await connection.commit()
      return { memberPositionId: currentRows[0].member_position_id, unchanged: true }
    }
    
    await connection.query(
      `UPDATE Member_Position
       SET is_current = 0, end_date = CURRENT_DATE
       WHERE member_id = ? AND society_id = ? AND is_current = 1`,
      [memberId, societyId]
    )

    let insertedId = null
    try {
      const [result] = await connection.query(
        `INSERT INTO Member_Position (member_id, position_id, society_id, is_current, assignment_date)
         VALUES (?, ?, ?, 1, CURRENT_DATE)`,
        [memberId, positionId, societyId]
      )
      insertedId = result.insertId
    } catch (error) {
      if (error.code !== 'ER_DUP_ENTRY') {
        throw error
      }

      // If same-day duplicate exists, reactivate that row instead of failing.
      const [existingRows] = await connection.query(
        `SELECT member_position_id
         FROM Member_Position
         WHERE member_id = ?
           AND position_id = ?
           AND society_id = ?
           AND assignment_date = CURRENT_DATE
         LIMIT 1`,
        [memberId, positionId, societyId]
      )

      if (existingRows.length === 0) {
        throw error
      }

      insertedId = existingRows[0].member_position_id
      await connection.query(
        `UPDATE Member_Position
         SET is_current = 1, end_date = NULL
         WHERE member_position_id = ?`,
        [insertedId]
      )
    }

    await connection.commit()
    return { memberPositionId: insertedId }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

async function listPositions() {
  const [rows] = await db.query('SELECT * FROM `Position` ORDER BY authority_level DESC')
  return rows
}

async function getNotifications(memberId, unreadOnly = false) {
  let query = `SELECT n.*, e.event_name, np.purpose AS perm_purpose
     FROM Notification n
     LEFT JOIN Event e ON e.event_id = n.related_event_id
     LEFT JOIN Night_Permission np ON np.permission_id = n.related_perm_id
     WHERE n.recipient_id = ?`
     
  if (unreadOnly) {
    query += ` AND n.is_read = 0`
  }
  query += ` ORDER BY n.created_at DESC LIMIT 50`

  const [rows] = await db.query(query, [memberId])
  return rows
}

async function markNotificationsRead(memberId) {
  const [result] = await db.query(
    `UPDATE Notification SET is_read = 1 WHERE recipient_id = ? AND is_read = 0`,
    [memberId]
  )
  return { updated: result.affectedRows }
}

async function getUnreadCount(memberId) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS cnt FROM Notification WHERE recipient_id = ? AND is_read = 0`,
    [memberId]
  )
  return rows[0] ? rows[0].cnt : 0
}

async function countSocietyEvents(societyId, fromDate, toDate) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS cnt FROM Event
     WHERE society_id = ?
       AND event_date BETWEEN ? AND ?`,
    [societyId, fromDate, toDate]
  )
  return rows[0] ? rows[0].cnt : 0
}

async function calculatePendingDays(submissionDate) {
  const [rows] = await db.query(
    `SELECT DATEDIFF(CURRENT_DATE, ?) AS days`,
    [submissionDate]
  )
  return rows[0] ? rows[0].days : 0
}

async function checkVenueAvailability({ venueId, eventDate, startTime, endTime, excludeEventId }) {
  const [rows] = await db.query(
    `SELECT fn_check_venue_availability(?, ?, ?, ?) AS available`,
    [venueId, eventDate, startTime, endTime]
  )
  return rows[0] ? (rows[0].available === 1 || rows[0].available === true) : true
}

async function getAuditLog(filters = {}) {
  const clauses = []
  const params = []

  if (filters.tableName) {
    clauses.push('table_name = ?')
    params.push(filters.tableName)
  }
  if (filters.operation) {
    clauses.push('operation = ?')
    params.push(filters.operation)
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
  const [rows] = await db.query(
    `SELECT * FROM Audit_Log ${where} ORDER BY changed_at DESC LIMIT 100`,
    params
  )
  return rows
}

async function batchCompleteExpiredPermissions() {
  await db.query(`CALL sp_batch_update_expired_permissions()`)
  return { completed: true }
}

module.exports = {
  listMembers,
  getMemberById,
  getMemberCurrentPosition,
  listMemberPositions,
  assignPosition,
  listPositions,
  getNotifications,
  markNotificationsRead,
  getUnreadCount,
  countSocietyEvents,
  calculatePendingDays,
  checkVenueAvailability,
  getAuditLog,
  batchCompleteExpiredPermissions,
}
