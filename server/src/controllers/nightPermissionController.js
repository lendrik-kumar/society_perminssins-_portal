const nightPermissionService = require('../services/nightPermissionService')
const { toPositiveInt, requireFields } = require('../utils/validation')

function resolveSocietyIdForWrite(user, requestedSocietyId) {
  const requested = requestedSocietyId ? Number(requestedSocietyId) : null
  if (user.role === 'admin') {
    if (!requested || !Number.isInteger(requested) || requested <= 0) {
      throw new Error('societyId is required for admin submissions')
    }
    return requested
  }

  if (!user.societyId) {
    throw new Error('User is not assigned to a society')
  }

  if (requested && Number(requested) !== Number(user.societyId)) {
    throw new Error('Cannot submit for another society')
  }

  return Number(user.societyId)
}

function canAccessNightPermission(user, permissionRecord) {
  if (user.role === 'admin') return true
  if (user.role === 'member') return permissionRecord.requested_by === user.memberId
  return user.societyId && user.societyId === permissionRecord.society_id
}

async function submitNightPermission(req, res) {
  try {
    const societyId = resolveSocietyIdForWrite(req.user, req.body?.societyId)
    const numberOfMembers = toPositiveInt(req.body?.numberOfMembers, 'numberOfMembers')
    requireFields(req.body, ['permissionDate', 'startTime', 'endTime', 'purpose'])

    const result = await nightPermissionService.requestNightPermission({
      ...req.body,
      societyId,
      numberOfMembers,
      requestedBy: req.user?.memberId,
    })
    return res.status(201).json(result)
  } catch (error) {
    if (error.message === 'Cannot submit for another society' || error.message === 'User is not assigned to a society') {
      return res.status(403).json({ error: error.message })
    }
    return res.status(400).json({ error: error.message })
  }
}

async function approveNightPermission(req, res) {
  try {
    const result = await nightPermissionService.approveNightPermission({
      ...req.body,
      approverId: req.user?.memberId,
      permissionId: toPositiveInt(req.params.permissionId, 'permissionId'),
    })
    return res.json(result)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
}

async function listNightPermissions(req, res) {
  try {
    const filters = { ...req.query }
    if (req.user.role === 'member') {
      filters.requestedBy = req.user.memberId
    } else if (['office_bearer', 'faculty_advisor'].includes(req.user.role)) {
      filters.societyId = req.user.societyId
    }

    const results = await nightPermissionService.listNightPermissions(filters)
    return res.json(results)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function getNightPermissionApprovals(req, res) {
  try {
    const permissionId = toPositiveInt(req.params.permissionId, 'permissionId')
    const permission = await nightPermissionService.getNightPermissionById(permissionId)
    if (!permission) return res.status(404).json({ error: 'Night permission request not found' })
    if (!canAccessNightPermission(req.user, permission)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }

    const results = await nightPermissionService.getNightPermissionApprovals(permissionId)
    return res.json(results)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

module.exports = {
  submitNightPermission,
  approveNightPermission,
  listNightPermissions,
  getNightPermissionApprovals,
}
