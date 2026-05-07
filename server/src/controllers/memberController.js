const memberService = require('../services/memberService')
const { toPositiveInt } = require('../utils/validation')

function canAccessMember(requester, targetMember) {
  if (requester.role === 'admin') return true
  if (requester.memberId === targetMember.member_id) return true

  const isPrivilegedInSociety = ['office_bearer', 'faculty_advisor'].includes(requester.role)
  return isPrivilegedInSociety && requester.societyId && requester.societyId === targetMember.society_id
}

async function listMembers(req, res) {
  try {
    const filters = { ...req.query }

    if (filters.societyId !== undefined) {
      filters.societyId = toPositiveInt(filters.societyId, 'societyId')
    }
    if (filters.memberId !== undefined) {
      filters.memberId = toPositiveInt(filters.memberId, 'memberId')
    }

    if (req.user.role === 'member') {
      filters.memberId = req.user.memberId
    } else if (['office_bearer', 'faculty_advisor'].includes(req.user.role)) {
      filters.societyId = req.user.societyId
    }

    const members = await memberService.listMembers(filters)
    return res.json(members)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function getMember(req, res) {
  try {
    const memberId = toPositiveInt(req.params.memberId, 'memberId')
    const member = await memberService.getMemberById(memberId)
    if (!member) return res.status(404).json({ error: 'Member not found' })

    if (!canAccessMember(req.user, member)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }

    return res.json(member)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function getMemberPosition(req, res) {
  try {
    const memberId = toPositiveInt(req.params.memberId, 'memberId')
    const targetMember = await memberService.getMemberById(memberId)
    if (!targetMember) return res.status(404).json({ error: 'Member not found' })
    if (!canAccessMember(req.user, targetMember)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }

    const { societyId } = req.query
    if (!societyId) return res.status(400).json({ error: 'societyId is required' })
    const validatedSocietyId = toPositiveInt(societyId, 'societyId')

    if (req.user.role !== 'admin' && Number(validatedSocietyId) !== Number(req.user.societyId)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }

    const pos = await memberService.getMemberCurrentPosition(memberId, validatedSocietyId)
    return res.json(pos || null)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function listMemberPositions(req, res) {
  try {
    const memberId = toPositiveInt(req.params.memberId, 'memberId')
    const targetMember = await memberService.getMemberById(memberId)
    if (!targetMember) return res.status(404).json({ error: 'Member not found' })
    if (!canAccessMember(req.user, targetMember)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }

    const positions = await memberService.listMemberPositions(memberId)
    return res.json(positions)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function assignPosition(req, res) {
  try {
    const payload = {
      memberId: toPositiveInt(req.body?.memberId, 'memberId'),
      positionId: toPositiveInt(req.body?.positionId, 'positionId'),
      societyId: toPositiveInt(req.body?.societyId, 'societyId'),
    }
    const result = await memberService.assignPosition(payload)
    return res.status(201).json(result)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
}

async function listPositions(req, res) {
  try {
    const positions = await memberService.listPositions()
    return res.json(positions)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function getNotifications(req, res) {
  try {
    const memberId = req.user?.memberId
    const unreadOnly = req.query.unread === 'true'
    const notifications = await memberService.getNotifications(memberId, unreadOnly)
    return res.json(notifications)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function markNotificationsRead(req, res) {
  try {
    const memberId = req.user?.memberId
    const result = await memberService.markNotificationsRead(memberId)
    return res.json(result)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function getUnreadCount(req, res) {
  try {
    const memberId = req.user?.memberId
    const count = await memberService.getUnreadCount(memberId)
    return res.json({ count })
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function getAuditLog(req, res) {
  try {
    const logs = await memberService.getAuditLog(req.query)
    return res.json(logs)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function batchCompleteExpiredPermissions(req, res) {
  try {
    const result = await memberService.batchCompleteExpiredPermissions()
    return res.json(result)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function checkVenueAvailability(req, res) {
  try {
    const payload = {
      venueId: toPositiveInt(req.query?.venueId, 'venueId'),
      eventDate: req.query?.eventDate,
      startTime: req.query?.startTime,
      endTime: req.query?.endTime,
      excludeEventId: req.query?.excludeEventId,
    }
    if (!payload.eventDate || !payload.startTime || !payload.endTime) {
      return res.status(400).json({ error: 'eventDate, startTime, and endTime are required' })
    }

    const result = await memberService.checkVenueAvailability(payload)
    return res.json({ available: result })
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

module.exports = {
  listMembers,
  getMember,
  getMemberPosition,
  listMemberPositions,
  assignPosition,
  listPositions,
  getNotifications,
  markNotificationsRead,
  getUnreadCount,
  getAuditLog,
  batchCompleteExpiredPermissions,
  checkVenueAvailability,
}
