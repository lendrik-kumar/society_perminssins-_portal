const express = require('express')
const memberController = require('../controllers/memberController')
const { authRequired, requireRole } = require('../middleware/auth')

const router = express.Router()

// Members
router.get('/', authRequired, memberController.listMembers)
router.get('/positions/all', authRequired, memberController.listPositions)
router.get('/notifications', authRequired, memberController.getNotifications)
router.get('/notifications/unread-count', authRequired, memberController.getUnreadCount)
router.put('/notifications/read', authRequired, memberController.markNotificationsRead)
router.get('/audit-log', authRequired, requireRole(['admin']), memberController.getAuditLog)
router.post(
  '/batch/complete-expired',
  authRequired,
  requireRole(['admin']),
  memberController.batchCompleteExpiredPermissions
)
router.get('/venue-availability', authRequired, memberController.checkVenueAvailability)
router.get('/:memberId', authRequired, memberController.getMember)
router.get('/:memberId/position', authRequired, memberController.getMemberPosition)
router.get('/:memberId/positions', authRequired, memberController.listMemberPositions)
router.post(
  '/positions',
  authRequired,
  requireRole(['admin']),
  memberController.assignPosition
)

module.exports = router
