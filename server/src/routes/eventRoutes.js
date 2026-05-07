const express = require('express')
const eventController = require('../controllers/eventController')
const { authRequired, requireRole } = require('../middleware/auth')
const { approvalRateLimit } = require('../middleware/rateLimit')

const router = express.Router()

router.get('/', authRequired, eventController.listEvents)
router.get('/:eventId/approvals', authRequired, eventController.getEventApprovals)
router.post('/', authRequired, eventController.submitEvent)
router.post(
  '/:eventId/approve',
  authRequired,
  approvalRateLimit,
  requireRole(['office_bearer', 'faculty_advisor']),
  eventController.approveEvent
)

module.exports = router
