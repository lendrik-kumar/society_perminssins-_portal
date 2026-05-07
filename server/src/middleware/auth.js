const { verifyToken } = require('../utils/tokens')
const { getActiveMemberById } = require('../services/authService')

async function authRequired(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null

  if (!token) {
    return res.status(401).json({ error: 'Missing authorization token' })
  }

  try {
    const payload = verifyToken(token)
    const member = await getActiveMemberById(payload.memberId)
    if (!member) {
      return res.status(401).json({ error: 'Invalid or expired token' })
    }

    req.user = member
    return next()
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

function requireRole(roles = []) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }
    return next()
  }
}

module.exports = {
  authRequired,
  requireRole,
}
