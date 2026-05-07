const db = require('../db/database')
const { hashPassword, verifyPassword } = require('../utils/passwords')
const { signToken } = require('../utils/tokens')

const ALLOWED_ROLES = new Set(['member', 'office_bearer', 'faculty_advisor', 'admin'])

async function validateRegistrationPayload(payload) {
  const required = ['enrollmentNumber', 'name', 'email', 'department', 'year', 'password']
  for (const key of required) {
    if (!payload[key]) {
      throw new Error(`${key} is required`)
    }
  }

  const email = String(payload.email).trim().toLowerCase()
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailPattern.test(email)) {
    throw new Error('Invalid email format')
  }

  const year = Number(payload.year)
  if (!Number.isInteger(year) || year < 1 || year > 5) {
    throw new Error('year must be between 1 and 5')
  }

  if (String(payload.password).length < 8) {
    throw new Error('password must be at least 8 characters long')
  }

  let societyId = payload.societyId ? Number(payload.societyId) : null
  if (societyId !== null) {
    if (!Number.isInteger(societyId) || societyId <= 0) {
      throw new Error('societyId must be a positive integer')
    }
    const [societies] = await db.query(
      `SELECT society_id FROM Society WHERE society_id = ? AND status = 'active' LIMIT 1`,
      [societyId]
    )
    if (societies.length === 0) {
      throw new Error('Invalid societyId')
    }
  }

  return {
    email,
    year,
    societyId,
  }
}

async function registerMember(payload) {
  const { email, year, societyId } = await validateRegistrationPayload(payload)

  const passwordHash = hashPassword(payload.password)
  const role = 'member'
  const [result] = await db.execute(
    `INSERT INTO Member (enrollment_number, name, email, phone, department, year, password_hash, role, society_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.enrollmentNumber,
      payload.name,
      email,
      payload.phone || null,
      payload.department,
      year,
      passwordHash,
      role,
      societyId
    ]
  )

  return { memberId: result.insertId }
}

async function createMemberByAdmin(payload) {
  const { email, year, societyId } = await validateRegistrationPayload(payload)
  const role = payload.role || 'member'

  if (!ALLOWED_ROLES.has(role)) {
    throw new Error('Invalid role')
  }

  if (role !== 'admin' && societyId === null) {
    throw new Error('societyId is required for non-admin roles')
  }

  const passwordHash = hashPassword(payload.password)
  const [result] = await db.execute(
    `INSERT INTO Member (enrollment_number, name, email, phone, department, year, password_hash, role, society_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.enrollmentNumber,
      payload.name,
      email,
      payload.phone || null,
      payload.department,
      year,
      passwordHash,
      role,
      societyId,
    ]
  )

  return { memberId: result.insertId, role, societyId }
}

async function loginMember({ email, password }) {
  const [rows] = await db.execute(
    `SELECT member_id, name, email, password_hash, role, society_id, status
     FROM Member
     WHERE email = ?`,
    [email]
  )
  if (rows.length === 0) {
    return null
  }

  const member = rows[0]
  if (member.status !== 'active') {
    return null
  }

  if (!verifyPassword(password, member.password_hash)) {
    return null
  }

  const token = signToken({
    memberId: member.member_id,
    role: member.role,
    societyId: member.society_id,
  })

  return {
    token,
    member: {
      memberId: member.member_id,
      name: member.name,
      role: member.role,
      email: member.email,
      societyId: member.society_id,
    },
  }
}

async function getActiveMemberById(memberId) {
  const [rows] = await db.execute(
    `SELECT member_id, role, society_id, status
     FROM Member
     WHERE member_id = ?
     LIMIT 1`,
    [memberId]
  )

  const member = rows[0]
  if (!member || member.status !== 'active') {
    return null
  }

  return {
    memberId: member.member_id,
    role: member.role,
    societyId: member.society_id,
    status: member.status,
  }
}

module.exports = {
  registerMember,
  createMemberByAdmin,
  loginMember,
  getActiveMemberById,
}
