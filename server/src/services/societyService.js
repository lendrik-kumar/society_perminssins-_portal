const db = require('../db/database')

async function createSociety(payload) {
  const [result] = await db.query(
    `INSERT INTO Society (name, description, founding_date, category, faculty_advisor_id, email, contact_number, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.name,
      payload.description || null,
      payload.foundingDate,
      payload.category,
      payload.facultyAdvisorId || null,
      payload.email,
      payload.contactNumber || null,
      payload.status || 'active'
    ]
  )
  return { societyId: result.insertId }
}

async function listSocieties() {
  const [rows] = await db.query('SELECT * FROM Society ORDER BY name ASC')
  return rows
}

async function getSociety(societyId) {
  const [rows] = await db.query('SELECT * FROM Society WHERE society_id = ?', [societyId])
  return rows[0] || null
}

module.exports = {
  createSociety,
  listSocieties,
  getSociety,
}
