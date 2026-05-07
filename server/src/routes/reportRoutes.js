const express = require('express')
const reportController = require('../controllers/reportController')
const { authRequired, requireRole } = require('../middleware/auth')

const router = express.Router()

router.get('/dashboard-stats', authRequired, reportController.dashboardStats)
router.get('/recent-activity', authRequired, reportController.recentActivity)
router.get('/event-stats', authRequired, reportController.eventStats)
router.get('/approval-stats', authRequired, reportController.approvalStats)
router.get('/approval-time-stats', authRequired, reportController.approvalTimeStats)
router.get('/top-societies', authRequired, reportController.topSocieties)
router.get(
  '/society/:societyId/monthly',
  authRequired,
  requireRole(['admin', 'faculty_advisor', 'office_bearer']),
  reportController.monthlyReport
)

module.exports = router
