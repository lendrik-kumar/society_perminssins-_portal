const eventService = require('../services/eventService')
const { toPositiveInt, toNonNegativeNumber, requireFields } = require('../utils/validation')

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

function canAccessEvent(user, eventRecord) {
  if (user.role === 'admin') return true
  if (user.role === 'member') return eventRecord.submitted_by === user.memberId
  return user.societyId && user.societyId === eventRecord.society_id
}

async function submitEvent(req, res) {
  try {
    const societyId = resolveSocietyIdForWrite(req.user, req.body?.societyId)
    const expectedParticipants = toPositiveInt(req.body?.expectedParticipants, 'expectedParticipants')
    const budgetEstimate = req.body?.budgetEstimate === undefined || req.body?.budgetEstimate === null || req.body?.budgetEstimate === ''
      ? 0
      : toNonNegativeNumber(req.body.budgetEstimate, 'budgetEstimate')

    requireFields(req.body, ['eventName', 'eventType', 'eventDate', 'startTime', 'endTime'])

    const result = await eventService.submitEventProposal({
      ...req.body,
      societyId,
      expectedParticipants,
      budgetEstimate,
      submittedBy: req.user?.memberId,
    })
    return res.status(201).json(result)
  } catch (error) {
    if (error.message === 'Cannot submit for another society' || error.message === 'User is not assigned to a society') {
      return res.status(403).json({ error: error.message })
    }
    return res.status(400).json({ error: error.message })
  }
}

async function approveEvent(req, res) {
  try {
    const result = await eventService.approveEvent({
      ...req.body,
      approverId: req.user?.memberId,
      eventId: toPositiveInt(req.params.eventId, 'eventId'),
    })
    return res.json(result)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
}

async function listEvents(req, res) {
  try {
    const filters = { ...req.query }
    if (req.user.role === 'member') {
      filters.submittedBy = req.user.memberId
    } else if (['office_bearer', 'faculty_advisor'].includes(req.user.role)) {
      filters.societyId = req.user.societyId
    }

    const events = await eventService.listEvents(filters)
    return res.json(events)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function getEventApprovals(req, res) {
  try {
    const eventId = toPositiveInt(req.params.eventId, 'eventId')
    const eventRecord = await eventService.getEventById(eventId)
    if (!eventRecord) return res.status(404).json({ error: 'Event not found' })
    if (!canAccessEvent(req.user, eventRecord)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }

    const approvals = await eventService.getEventApprovals(eventId)
    return res.json(approvals)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

module.exports = {
  submitEvent,
  approveEvent,
  listEvents,
  getEventApprovals,
}
